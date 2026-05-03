import { Router, type IRouter } from "express";
import healthRouter from "./health";
import summarizeRouter from "./summarize";
import searchProfessorRouter from "./search-professor";

const router: IRouter = Router();

router.use(healthRouter);
router.use(searchProfessorRouter);
router.use(summarizeRouter);

export default router;
