import express from "express";
import { createEvaluation, getEvaluationById } from "../controllers/evaluation.controller";
import { generateInsight } from "../controllers/evaluation.controller";
import { getEvaluationsByPerson } from "../controllers/evaluation.controller";
import { getEvaluationSummary } from "../controllers/evaluation.controller";
const router = express.Router();

router.post("/", createEvaluation);

router.get("/:id", getEvaluationById);

router.post("/:id/generate-insight", generateInsight);

router.get("/", getEvaluationsByPerson);

router.get("/summary/:personId", getEvaluationSummary);

export default router;