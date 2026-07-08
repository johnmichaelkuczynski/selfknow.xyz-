import { Router, type IRouter } from "express";
import healthRouter from "./health";
import storageRouter from "./storage";
import speakingRouter from "./speaking";
import speakingDiagnosticsRouter from "./speakingDiagnostics";
import { isAuthenticated } from "../auth/setup";

const router: IRouter = Router();

router.use(healthRouter);
router.use(storageRouter);
// Course data is per-user — require a signed-in session.
router.use(isAuthenticated, speakingRouter);
router.use(isAuthenticated, speakingDiagnosticsRouter);

export default router;
