import express from "express";

import {
  createChatMessage,
  fetchChatMessages,
} from "../controllers/chat.controller.js";

import { protect } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.js";
import { chatRateLimit } from "../middleware/chatRateLimit.js";
import { chatSchema } from "../services/chat.validation.js";

const router = express.Router();

router.get("/:id/chat", fetchChatMessages);

router.post(
  "/:id/chat",
  protect,
  chatRateLimit,
  validate(chatSchema),
  createChatMessage
);

export default router;