import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import themesRouter from "./themes";
import formsRouter from "./forms";
import fieldsRouter from "./fields";
import responsesRouter from "./responses";
import analyticsRouter from "./analytics";
import publicRouter from "./public";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(themesRouter);
router.use(formsRouter);
router.use(fieldsRouter);
router.use(responsesRouter);
router.use(analyticsRouter);
router.use(publicRouter);

export default router;

