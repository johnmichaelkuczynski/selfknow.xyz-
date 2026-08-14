import { Router, type IRouter } from "express";
import healthRouter from "./health";
import storageRouter from "./storage";
import speakingRouter from "./speaking";
import speakingDiagnosticsRouter from "./speakingDiagnostics";
import { isAuthenticated } from "../auth/setup";

const router: IRouter = Router();

router.use(healthRouter);
router.use(storageRouter);

// Course-content GET routes are publicly readable (no account needed to browse).
// All mutations and AI features require an authenticated session.
const PUBLIC_GET_PATTERNS = [
  /^\/speaking\/overview$/,
  /^\/speaking\/units\/\d+$/,
  /^\/speaking\/lectures\/\d+$/,
  /^\/speaking\/lectures\/\d+\/starters$/,
  /^\/course\/download$/,
];

router.use((req, res, next) => {
  const isPublicRead =
    req.method === "GET" &&
    PUBLIC_GET_PATTERNS.some((p) => p.test(req.path));
  if (isPublicRead) return next();
  return isAuthenticated(req, res, next);
});

router.use(speakingRouter);
router.use(isAuthenticated, speakingDiagnosticsRouter);

export default router;
