import app from "../../api-server/src/app.js";

// This handler keeps the frontend Vercel project self-contained: the same
// project serves the static Vite output and forwards /api requests to the
// Express application without starting a long-running listener.
export default app;
