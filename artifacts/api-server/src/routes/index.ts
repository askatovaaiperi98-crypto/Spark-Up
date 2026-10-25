import { Router, type IRouter } from "express";
import healthRouter from "./health";
import publicRouter from "./public";
import accountRouter from "./account";
import eventRegistrationsRouter from "./event-registrations";
import volunteerRouter from "./volunteer";

const router: IRouter = Router();

router.use(healthRouter);
router.use(publicRouter);
router.use(accountRouter);
router.use(eventRegistrationsRouter);
router.use(volunteerRouter);

export default router;
