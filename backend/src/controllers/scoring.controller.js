import { recordDelivery } from "../services/scoring.service.js";
import { broadcastBall } from "../services/socket.service.js";

export const addDelivery = async (req, res, next) => {
  try {
    const ball = await recordDelivery(
      req.params.id,
      req.body
    );

    await broadcastBall(
      req.app.get("io"),
      ball.toObject()
    );

    res.status(201).json({
      message: "Delivery recorded successfully",
      ball,
    });
  } catch (error) {
    next(error);
  }
};