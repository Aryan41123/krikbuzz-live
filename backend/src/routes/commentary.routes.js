import express from "express";
import { getCommentary } from "../controllers/commentary.controller.js";

const router = express.Router();

router.get("/:id/commentary", getCommentary);

export default router;