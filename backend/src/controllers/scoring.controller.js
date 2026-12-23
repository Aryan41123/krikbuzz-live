import { recordDelivery } from "../services/scoring.service.js";

export const addDelivery = async (req, res, next) => {
  try {
    const ball = await recordDelivery(
      req.params.id,
      req.body
    );

    res.status(201).json({
      message: "Delivery recorded successfully",
      ball,
    });
  } catch (error) {
    next(error);
  }
};