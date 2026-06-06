import { getAuth } from "@clerk/express";
import type { Request, Response, NextFunction } from "express";

// The Clerk user id of the authenticated caller, attached by requireAuth.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

/**
 * Gate a route (or router) behind a signed-in Clerk session. On success the
 * caller's Clerk user id is exposed as `req.userId` for per-user data scoping;
 * otherwise the request is rejected with 401 before any handler runs.
 */
export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.userId = userId;
  next();
}
