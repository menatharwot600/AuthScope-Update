import app from "./app";
import { logger } from "./lib/logger";
import { ensureAuthScopeSeedData } from "./lib/authscope-lab";
import { isLocalDemoAuthEnabled } from "@workspace/db/local-demo";

const rawPort = process.env["API_PORT"] ?? process.env["PORT"] ?? "5000";

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function start(): Promise<void> {
  await ensureAuthScopeSeedData();
  const onListen = (): void => {
    logger.info({ port }, "Server listening");
  };
  const server = isLocalDemoAuthEnabled()
    ? app.listen(port, "127.0.0.1", onListen)
    : app.listen(port, onListen);
  server.on("error", (err) => {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  });
}

void start().catch((err: unknown) => {
  logger.error({ err }, "Failed to initialize API server");
  process.exit(1);
});
