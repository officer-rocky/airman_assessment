import { Pool } from "pg";

export const pool = new Pool({
    user: "postgres",
    host: "localhost",
    database: "airman_db",
    password: "Amisha@123",
    port: 5432,
});