import express from "express";

import {
  getMatches,
  getMatchBalls,
} from "../controllers/match.controller.js";

import {
  addDelivery,
} from "../controllers/scoring.controller.js";

import {
  protect,
  authorize,
} from "../middleware/auth.middleware.js";

import { validate } from "../middleware/validate.js";

import {
  deliverySchema,
} from "../services/scoring.validation.js";

const router = express.Router();

router.get("/", getMatches);

router.get("/:id/balls", getMatchBalls);

router.post(
  "/:id/balls",
  protect,
  authorize("admin"),
  validate(deliverySchema),
  addDelivery
);

export default router;