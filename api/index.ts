import app from "../artifacts/api-server/src/app.js";

// Vercel invokes this module as a serverless Node function.  The regular
// development entrypoint (artifacts/api-server/src/index.ts) intentionally
// owns the long-running local listener and is not imported here.
export default app;
