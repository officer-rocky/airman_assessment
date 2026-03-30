import { Request, Response } from "express";
import { pool } from "../config/db";
import axios from "axios";


//  CREATE EVALUATION
export const createEvaluation = async (req: Request, res: Response) => {
    try {
        const {
            personId,
            evaluatorId,
            courseId,
            periodStart,
            periodEnd,
            overallRating,
            technicalRating,
            nonTechnicalRating,
            remarks,
            status,
        } = req.body;

        //  Basic validation
        if (
            !personId ||
            !evaluatorId ||
            !courseId ||
            !periodStart ||
            !periodEnd ||
            !overallRating ||
            !technicalRating ||
            !nonTechnicalRating
        ) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        //  Rating validation
        if (
            overallRating < 1 || overallRating > 5 ||
            technicalRating < 1 || technicalRating > 5 ||
            nonTechnicalRating < 1 || nonTechnicalRating > 5
        ) {
            return res.status(400).json({ error: "Ratings must be between 1 and 5" });
        }

        //  Date validation
        if (new Date(periodEnd) < new Date(periodStart)) {
            return res.status(400).json({ error: "periodEnd must be after periodStart" });
        }

        //  Check student
        const personCheck = await pool.query(
            "SELECT * FROM users WHERE id = $1 AND role = 'student'",
            [personId]
        );

        if (personCheck.rows.length === 0) {
            return res.status(400).json({ error: "Invalid student" });
        }

        //  Check evaluator
        const evaluatorCheck = await pool.query(
            "SELECT * FROM users WHERE id = $1 AND role IN ('instructor','admin')",
            [evaluatorId]
        );

        if (evaluatorCheck.rows.length === 0) {
            return res.status(400).json({ error: "Invalid evaluator" });
        }

        //  Prevent duplicates
        const existing = await pool.query(
            `SELECT * FROM evaluations 
             WHERE person_id = $1 
             AND course_id = $2 
             AND period_start = $3 
             AND period_end = $4`,
            [personId, courseId, periodStart, periodEnd]
        );

        if (existing.rows.length > 0) {
            return res.status(400).json({
                error: "Evaluation already exists for this period",
            });
        }

        const user = (req as any).user;

        if (user.role === "student") {
            return res.status(403).json({ error: "Students cannot create evaluations" });
        }

        //  Insert evaluation ONLY
        const result = await pool.query(
            `INSERT INTO evaluations (
                tenant_id, person_id, evaluator_id, course_id,
                period_start, period_end,
                overall_rating, technical_rating, non_technical_rating,
                remarks, status
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
            RETURNING *`,
            [
                1,
                personId,
                evaluatorId,
                courseId,
                periodStart,
                periodEnd,
                overallRating,
                technicalRating,
                nonTechnicalRating,
                remarks,
                status || "draft",
            ]
        );

        res.json(result.rows[0]);

    } catch (err: any) {
        console.error(err);
        res.status(500).json({ error: "Internal server error" });
    }
};



//  GET EVALUATION BY ID
export const getEvaluationById = async (req: Request, res: Response) => {
    try {
        
        const id = Number(req.params.id);

        const result = await pool.query(
            `
            SELECT 
                e.id,
                e.period_start,
                e.period_end,
                e.overall_rating,
                e.technical_rating,
                e.non_technical_rating,
                e.remarks,
                e.status,

                u.name AS student_name,
                ev.name AS evaluator_name,
                c.name AS course_name,

                ei.summary,
                ei.focus_areas,
                ei.study_recommendations

            FROM evaluations e
            JOIN users u ON u.id = e.person_id
            JOIN users ev ON ev.id = e.evaluator_id
            JOIN courses c ON c.id = e.course_id
            LEFT JOIN evaluation_insights ei ON ei.evaluation_id = e.id

            WHERE e.id = $1
            `,
            [id]
        );
        const user = (req as any).user;
        if (user.role === "student" && user.id !== result.rows[0].person_id) {
            return res.status(403).json({ error: "Forbidden" });
        }

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Evaluation not found" });
        }

        res.json(result.rows[0]);

    } catch (err: any) {
        console.error(err);
        res.status(500).json({ error: "Internal server error" });
    }
};



//  GENERATE INSIGHT (CALL FASTAPI)
export const generateInsight = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const user = (req as any).user;

        if (user.role === "student") {
            return res.status(403).json({ error: "Forbidden" });
        }
        // 1️ Fetch evaluation
        const evalResult = await pool.query(
            `
            SELECT 
                e.*,
                u.name AS student_name,
                c.name AS course_name
            FROM evaluations e
            JOIN users u ON u.id = e.person_id
            JOIN courses c ON c.id = e.course_id
            WHERE e.id = $1
            `,
            [id]
        );

        if (evalResult.rows.length === 0) {
            return res.status(404).json({ error: "Evaluation not found" });
        }

        const evaluation = evalResult.rows[0];

        // 2️ Call FastAPI (Maverick)
        const response = await axios.post(
            "http://127.0.0.1:8000/insights/generate",
            {
                student_name: evaluation.student_name,
                course_name: evaluation.course_name,
                overall_rating: evaluation.overall_rating,
                technical_rating: evaluation.technical_rating,
                non_technical_rating: evaluation.non_technical_rating,
                remarks: evaluation.remarks,
            }
        );

        const insight = response.data;

        // 3 Store insight
        await pool.query(
            `INSERT INTO evaluation_insights 
             (evaluation_id, summary, focus_areas, study_recommendations)
             VALUES ($1, $2, $3, $4)`,
            [
                id,
                insight.summary,
                insight.focus_areas,
                insight.study_recommendations,
            ]
        );

        res.json({
            message: "Insight generated successfully",
            insight,
        });

    } catch (err: any) {
        console.error(err);
        res.status(500).json({ error: "Failed to generate insight" });
    }
};

export const getEvaluationsByPerson = async (req: Request, res: Response) => {
    try {
        const { personId } = req.query;

        if (!personId) {
            return res.status(400).json({ error: "personId is required" });
        }

        const result = await pool.query(
            `
            SELECT *
            FROM evaluations
            WHERE person_id = $1
            ORDER BY period_start DESC
            `,
            [personId]
        );

        res.json(result.rows);

    } catch (err: any) {
        console.error(err);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getEvaluationSummary = async (req: Request, res: Response) => {
    try {
        const personId = Number(req.params.personId);

        const result = await pool.query(
            `
            SELECT 
                COUNT(*) as total_evaluations,
                AVG(overall_rating)::numeric(10,2) as avg_overall,
                AVG(technical_rating)::numeric(10,2) as avg_technical,
                AVG(non_technical_rating)::numeric(10,2) as avg_non_technical
            FROM evaluations
            WHERE person_id = $1
            `,
            [personId]
        );

        const trend = await pool.query(
            `
            SELECT period_start, overall_rating
            FROM evaluations
            WHERE person_id = $1
            ORDER BY period_start DESC
            LIMIT 3
            `,
            [personId]
        );

        res.json({
            summary: result.rows[0],
            last_3_trends: trend.rows
        });

    } catch (err: any) {
        console.error(err);
        res.status(500).json({ error: "Internal server error" });
    }
};