// Passport sets req.user; our auth bridge then mirrors the numeric DB id as
// the string req.userId that all speaking routes read for per-user scoping.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export {};
