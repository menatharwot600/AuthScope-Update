// Vercel serverless entrypoint for the dedicated AuthScope API deployment.
// The listener in src/index.ts is intentionally not imported here.
// @ts-expect-error bundled JavaScript entrypoint
import app from "../dist/app.mjs";

export default app;
