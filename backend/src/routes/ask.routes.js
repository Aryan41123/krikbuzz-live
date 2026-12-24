import express from "express";
import { askMatchQuestion } from "../controllers/ask.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.js";
import { askSchema } from "../services/ask.validation.js";

const router = express.Router();

router.post(
  "/:id/ask",
  protect,
  validate(askSchema),
  askMatchQuestion
);

export default router;