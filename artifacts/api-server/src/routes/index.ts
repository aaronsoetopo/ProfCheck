import { Router, type IRouter } from "express";
import healthRouter from "./health";
import summarizeRouter from "./summarize";
import searchProfessorRouter from "./search-professor";
import verdictRouter from "./verdict";
import compareVerdictRouter from "./compare-verdict";
import studyPlanRouter from "./study-plan";

const router: IRouter = Router();

router.use(healthRouter);
router.use(searchProfessorRouter);
router.use(summarizeRouter);
router.use(verdictRouter);
router.use(compareVerdictRouter);
router.use(studyPlanRouter);

export default router;
