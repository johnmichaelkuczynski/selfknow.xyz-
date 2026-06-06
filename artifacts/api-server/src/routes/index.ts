import { Router, type IRouter } from "express";
import healthRouter from "./health";
import storageRouter from "./storage";
import speakingRouter from "./speaking";
import speakingDiagnosticsRouter from "./speakingDiagnostics";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.use(healthRouter);
router.use(storageRouter);
// Everything below is per-user course data — require a signed-in Clerk session.
router.use(requireAuth, speakingRouter);
router.use(requireAuth, speakingDiagnosticsRouter);

export default router;
