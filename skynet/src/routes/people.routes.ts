import express from "express";
import { getPeople } from "../controllers/people.controllers";

const router = express.Router();

router.get("/", getPeople);

export default router;