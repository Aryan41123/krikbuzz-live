import express from "express";
import { getMatches, getMatchBalls } from "../controllers/match.controller.js";
import { controlSimulator } from "../controllers/simulator.controller.js";
import { simulatorSchema } from "../services/simulator.validation.js";
import { addDelivery } from "../controllers/scoring.controller.js";
import { protect, authorize } from "../middleware/auth.middleware.js";
import { getLeaderboard } from "../controllers/leaderboard.controller.js";
import { validate } from "../middleware/validate.js";
import { deliverySchema } from "../services/scoring.validation.js";
import { createPrediction } from "../controllers/prediction.controller.js";
import { predictionSchema } from "../services/prediction.validation.js";

const router = express.Router();

router.get("/", getMatches);

router.get("/:id/balls", getMatchBalls);

router.post(
  "/:id/balls",
  protect,
  authorize("admin"),
  validate(deliverySchema),
  addDelivery,
);

router.post(
  "/:id/simulate",
  protect,
  authorize("admin"),
  validate(simulatorSchema),
  controlSimulator,
);

router.post(
  "/:id/predictions",
  protect,
  validate(predictionSchema),
  createPrediction
);

router.get("/:id/leaderboard", getLeaderboard);

export default router;
