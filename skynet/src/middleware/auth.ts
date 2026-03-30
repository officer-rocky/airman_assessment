import { Request, Response, NextFunction } from "express";

export const fakeAuth = (req: Request, res: Response, next: NextFunction) => {
    const userId = req.headers["x-user-id"];
    const role = req.headers["x-user-role"];

    if (!userId || !role) {
        return res.status(401).json({ error: "Unauthorized" });
    }

    (req as any).user = {
        id: Number(userId),
        role,
    };

    next();
};