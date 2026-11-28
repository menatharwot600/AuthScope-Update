import { getAuth } from "@clerk/express";
import { isLocalDemoAuthEnabled } from "@workspace/db/local-demo";
import type { RequestHandler, Response } from "express";
import { authenticationStatus } from "./authscope-policy";

const localDemoAuthEnabled = isLocalDemoAuthEnabled();
const localDemoUserId = "local-demo-user";

export const requireAuth: RequestHandler = (req, res, next) => {
  if (localDemoAuthEnabled) {
    res.locals.authscopeUserId = localDemoUserId;
    next();
    return;
  }

  const userId = getAuth(req).userId;
  if (typeof userId !== "string" || authenticationStatus(userId) === 401) {
    res.status(401).json({ error: "Authentication is required." });
    return;
  }

  res.locals.authscopeUserId = userId;
  next();
};

export function getAuthenticatedUserId(res: Response): string {
  const userId = res.locals.authscopeUserId;
  if (typeof userId !== "string" || userId.length === 0) {
    throw new Error("Authenticated user context is missing.");
  }
  return userId;
}
