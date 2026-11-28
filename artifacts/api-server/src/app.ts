import express, { type ErrorRequestHandler, type Express } from "express";
import { pinoHttp } from "pino-http";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import { isLocalDemoAuthEnabled } from "@workspace/db/local-demo";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middlewares/clerkProxyMiddleware";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();
const localDemoAuthEnabled = isLocalDemoAuthEnabled();

const allowedOrigins = (process.env.CORS_ALLOWED_ORIGINS ?? "https://authscope-frontend.vercel.app")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// The API is deployed separately from the Vite frontend. CORS is opt-in via
// an explicit allow-list; localhost remains available for local development.
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) ||
          (process.env.NODE_ENV !== "production" &&
            (origin.startsWith("http://localhost:") || origin.startsWith("http://127.0.0.1:")))) {
        callback(null, true);
        return;
      }
      callback(new Error("Origin is not allowed by CORS."));
    },
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type", "Accept"],
    credentials: false,
  }),
);

if (
  !localDemoAuthEnabled &&
  (!process.env.CLERK_SECRET_KEY || !process.env.CLERK_PUBLISHABLE_KEY)
) {
  throw new Error(
    "CLERK_SECRET_KEY and CLERK_PUBLISHABLE_KEY are required unless the isolated local demo mode is explicitly enabled.",
  );
}

if (localDemoAuthEnabled) {
  app.use((req, res, next) => {
    const address = req.socket.remoteAddress?.replace(/^::ffff:/, "");
    if (address !== "127.0.0.1" && address !== "::1") {
      res.status(403).json({ error: "The local demo API is loopback-only." });
      return;
    }
    next();
  });
}

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
if (!localDemoAuthEnabled) {
  app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());
}
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (!localDemoAuthEnabled) {
  app.use(
    clerkMiddleware((req) => ({
      // Local development requests use localhost, which is not a custom
      // Clerk proxy host. Keep the host-aware lookup for deployed proxy
      // domains, but fall back to the configured development key so Clerk can
      // verify bearer tokens in the local browser session.
      publishableKey:
        publishableKeyFromHost(
          getClerkProxyHost(req) ?? "",
          process.env.CLERK_PUBLISHABLE_KEY,
        ) ?? process.env.CLERK_PUBLISHABLE_KEY,
    })),
  );
}

app.use("/api", router);
app.use("/api", (_req, res): void => {
  res.status(404).json({ error: "API route not found." });
});

const errorHandler: ErrorRequestHandler = (error, req, res, next): void => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const errorType =
    typeof error === "object" && error !== null && "type" in error
      ? String(error.type)
      : "";
  if (errorType === "entity.parse.failed") {
    res.status(400).json({ error: "Request body must contain valid JSON." });
    return;
  }
  if (errorType === "entity.too.large") {
    res.status(413).json({ error: "Request body is too large." });
    return;
  }

  logger.error(
    { err: error, method: req.method, path: req.path },
    "Unhandled API request error",
  );
  res.status(500).json({ error: "An unexpected server error occurred." });
};

app.use(errorHandler);

export default app;
