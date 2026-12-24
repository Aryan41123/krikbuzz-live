
import Match from "../models/Match.js";
import Ball from "../models/Ball.js";
import Prediction from "../models/Prediction.js";

export const submitPrediction = async ({
  matchId,
  userId,
  innings: requestedInnings,
  over: requestedOver,
  bucket,
}) => {
  const match = await Match.findOne({ matchId }).lean();

  if (!match) {
    const error = new Error("Match not found");
    error.statusCode = 404;
    throw error;
  }

  if (match.status !== "live") {
    const error = new Error("Match is not live");
    error.statusCode = 400;
    throw error;
  }

  const innings = match.innings.find(
    (item) => item.number === match.currentInnings
  );

  if (!innings || innings.isComplete) {
    const error = new Error("No active innings");
    error.statusCode = 400;
    throw error;
  }

  const expectedOver = Math.floor(innings.legalBalls / 6) + 1;

  const overAlreadyStarted = await Ball.exists({
    matchId,
    innings: match.currentInnings,
    over: expectedOver,
  });

  if (overAlreadyStarted) {
    const error = new Error(
      "Predictions are locked once an over has started"
    );
    error.statusCode = 409;
    throw error;
  }

  if (
    requestedInnings !== match.currentInnings ||
    requestedOver !== expectedOver
  ) {
    const error = new Error(
      `Prediction must target innings ${match.currentInnings}, over ${expectedOver}`
    );
    error.statusCode = 400;
    throw error;
  }

  try {
    return await Prediction.create({
      matchId,
      userId,
      innings: requestedInnings,
      over: requestedOver,
      bucket,
    });
  } catch (error) {
    if (error.code === 11000) {
      const duplicateError = new Error(
        "You have already predicted this over"
      );
      duplicateError.statusCode = 409;
      throw duplicateError;
    }

    throw error;
  }
};
