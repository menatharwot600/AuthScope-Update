// The API bundle is generated before Vercel compiles this function.
// @ts-expect-error bundled JavaScript entrypoint
import app from "../../api-server/dist/app.mjs";

// This handler keeps the frontend Vercel project self-contained: the same
// project serves the static Vite output and forwards /api requests to the
// Express application without starting a long-running listener.
export default app;
