import { submitPrediction } from "../services/prediction.service.js";

export const createPrediction = async (req, res, next) => {
  try {
    const prediction = await submitPrediction({
      matchId: req.params.id,
      userId: req.user._id,
      ...req.body,
    });

    res.status(201).json({
      message: "Prediction submitted successfully",
      prediction,
    });
  } catch (error) {
    next(error);
  }
};