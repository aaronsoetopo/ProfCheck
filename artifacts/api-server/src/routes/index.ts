import { Router, type IRouter } from "express";
import healthRouter from "./health";
import summarizeRouter from "./summarize";
import searchProfessorRouter from "./search-professor";
import verdictRouter from "./verdict";

const router: IRouter = Router();

router.use(healthRouter);
router.use(searchProfessorRouter);
router.use(summarizeRouter);
router.use(verdictRouter);

export default router;
