import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import signaturesRouter from "./signatures";

const router: IRouter = Router();

router.use(healthRouter);
router.use(usersRouter);
router.use(signaturesRouter);

export default router;
