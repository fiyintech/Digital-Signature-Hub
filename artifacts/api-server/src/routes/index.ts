import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import signaturesRouter from "./signatures";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(adminRouter);
router.use(usersRouter);
router.use(signaturesRouter);

export default router;
