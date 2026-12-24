import Prediction from "../models/Prediction.js";
import User from "../models/User.js";

export const getLeaderboard = async (req, res, next) => {
  try {
    const leaderboard = await Prediction.aggregate([
      {
        $match: {
          matchId: req.params.id,
          evaluated: true,
        },
      },
      {
        $group: {
          _id: "$userId",
          totalPoints: { $sum: "$points" },
          correctPredictions: {
            $sum: {
              $cond: [{ $eq: ["$points", 10] }, 1, 0],
            },
          },
          predictionsCount: { $sum: 1 },
        },
      },
      {
        $sort: {
          totalPoints: -1,
          correctPredictions: -1,
        },
      },
      {
        $limit: 100,
      },
    ]);

    const userIds = leaderboard.map((item) => item._id);

    const users = await User.find({
      _id: { $in: userIds },
    })
      .select("name")
      .lean();

    const userMap = new Map(
      users.map((user) => [
        user._id.toString(),
        user.name,
      ])
    );

    const formattedLeaderboard = leaderboard.map(
      (item, index) => ({
        rank: index + 1,
        userId: item._id,
        name: userMap.get(item._id.toString()) || "Unknown User",
        totalPoints: item.totalPoints,
        correctPredictions: item.correctPredictions,
        predictionsCount: item.predictionsCount,
      })
    );

    res.status(200).json({
      leaderboard: formattedLeaderboard,
    });
  } catch (error) {
    next(error);
  }
};