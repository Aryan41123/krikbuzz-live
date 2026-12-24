import Commentary from "../models/Commentary.js";

export const getCommentary = async (req, res, next) => {
  try {
    const { id } = req.params;

    const since = Math.max(
      0,
      Number.parseInt(req.query.since || "0", 10) || 0
    );

    const commentary = await Commentary.find({
      matchId: id,
      ballSeq: { $gt: since },
    })
      .sort({ ballSeq: 1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      commentary,
    });
  } catch (error) {
    next(error);
  }
};