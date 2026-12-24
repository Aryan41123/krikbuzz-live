import { askMatch } from "../services/ask.service.js";

export const askMatchQuestion = async (req, res, next) => {
  try {
    const answer = await askMatch({
      matchId: req.params.id,
      question: req.body.question,
    });

    res.status(200).json({ answer });
  } catch (error) {
    next(error);
  }
};