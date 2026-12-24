import { recordDelivery } from "../services/scoring.service.js";
import { broadcastBall } from "../services/socket.service.js";
import { generateAndBroadcastCommentary } from "../services/commentary.pipeline.js";

export const addDelivery = async (req, res, next) => {
  try {
    const ball = await recordDelivery(req.params.id, req.body);

    const io = req.app.get("io");

    await broadcastBall(io, ball.toObject());
    void generateAndBroadcastCommentary(ball, io);

    res.status(201).json({
      message: "Delivery recorded successfully",
      ball,
    });
  } catch (error) {
    next(error);
  }
};
