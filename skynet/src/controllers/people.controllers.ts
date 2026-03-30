import { Request, Response } from "express";
import { pool } from "../config/db";

export const getPeople = async (req: Request, res: Response) => {
    try {
        const { role, search } = req.query;

        let query = `
  SELECT 
    u.id,
    u.name,
    u.email,
    u.role,
    u.status,
    c.name AS course_name,

    -- correct evaluation count
    (
      SELECT COUNT(*) 
      FROM evaluations e 
      WHERE e.person_id = u.id
    ) AS evaluation_count,

    -- correct avg rating
    (
      SELECT ROUND(AVG(e.overall_rating), 2)
      FROM evaluations e
      WHERE e.person_id = u.id
    ) AS avg_rating

  FROM users u
  LEFT JOIN enrollments en ON en.student_id = u.id
  LEFT JOIN courses c ON c.id = en.course_id
  WHERE 1=1
`;
        const values: any[] = [];

        if (role) {
            values.push(role);
            query += ` AND u.role = $${values.length}`;
        }

        if (search) {
            values.push(`%${search}%`);
            query += ` AND (u.name ILIKE $${values.length} OR u.email ILIKE $${values.length})`;
        }

        query += `
      GROUP BY u.id, c.name
      ORDER BY u.id;
    `;

        const result = await pool.query(query, values);

        res.json(result.rows);
    } catch (err: any) {
        console.error(err);
        res.status(500).json({ error: "Internal server error" });
    }
};