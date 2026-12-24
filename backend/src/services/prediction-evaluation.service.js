
import Ball from "../models/Ball.js";
import Prediction from "../models/Prediction.js";

const buckets = ["0-5", "6-10", "11+"];

const getBucket = (runs) => {
  if (runs <= 5) return "0-5";
  if (runs <= 10) return "6-10";
  return "11+";
};

const getPoints = (predictedBucket, actualBucket) => {
  if (predictedBucket === actualBucket) {
    return 10;
  }

  const predictedIndex = buckets.indexOf(predictedBucket);
  const actualIndex = buckets.indexOf(actualBucket);

  return Math.abs(predictedIndex - actualIndex) === 1
    ? 3
    : 0;
};

export const evaluateOver = async ({
  matchId,
  innings,
  over,
  session,
}) => {
  const result = await Ball.aggregate([
    {
      $match: {
        matchId,
        innings,
        over,
      },
    },
    {
      $group: {
        _id: null,
        totalRuns: { $sum: "$totalRuns" },
      },
    },
  ]).session(session);

  const totalRuns = result[0]?.totalRuns ?? 0;
  const actualBucket = getBucket(totalRuns);

  const predictions = await Prediction.find({
    matchId,
    innings,
    over,
    evaluated: false,
  }).session(session);

  for (const prediction of predictions) {
    prediction.points = getPoints(
      prediction.bucket,
      actualBucket
    );

    prediction.evaluated = true;

    await prediction.save({ session });
  }

  return {
    totalRuns,
    actualBucket,
    evaluatedCount: predictions.length,
  };
};
