import express from "express";
import { pool } from "./config/db";
import peopleRoutes from "./routes/people.routes";
import evaluationRoutes from "./routes/evaluation.routes";
import { fakeAuth } from "./middleware/auth";

const app = express();
app.use(express.json());

app.get("/", (req, res) => {
    res.send("Skynet API Running");
});

app.listen(5000, () => {
    console.log("Server running on port 5000");
});

pool.connect()
    .then(() => console.log("DB Connected to airman_db"))
    .catch((err: any) => console.error(err));

app.use("/api/people", peopleRoutes);
app.use("/api/evaluations", evaluationRoutes);
app.use(fakeAuth);