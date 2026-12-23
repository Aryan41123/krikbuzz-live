
import express from "express";

import {
  signup,
  login,
  getMe,
} from "../controllers/auth.controller.js";

import { protect } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.js";

import {
  signupSchema,
  loginSchema,
} from "../services/auth.validation.js";

const router = express.Router();

router.post("/signup", validate(signupSchema), signup);

router.post("/login", validate(loginSchema), login);

router.get("/me", protect, getMe);

export default router;
