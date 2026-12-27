import Commentary from "../models/Commentary.js";
import Match from "../models/Match.js";
import { generateCommentary } from "../services/Commentary.service.js";

const calculateOvers = (legalBalls) => {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
};

export const generateAndBroadcastCommentary = async (ball, io) => {
  try {
    // 1. Find the match
    const match = await Match.findOne({
      matchId: ball.matchId,
    });

    if (!match) return;

    // 2. Get current innings
    const innings =
      match.innings[match.currentInnings - 1];

    if (!innings) return;

    // 3. Prepare match context
    const matchContext = {
      matchId: match.matchId,
      status: match.status,
      innings: match.currentInnings,
      score: `${innings.runs}/${innings.wickets}`,
      overs: calculateOvers(innings.legalBalls),
      runRate:
        innings.legalBalls > 0
          ? Number(
              (
                innings.runs /
                (innings.legalBalls / 6)
              ).toFixed(2)
            )
          : 0,
    };

    // 4. Generate commentary (Gemini for key moments, template fallback on quota limit)
    const { text, provider } = await generateCommentary(
      ball,
      matchContext
    );

    // 5. Save commentary (prevent duplicates)
    const commentary = await Commentary.findOneAndUpdate(
      {
        matchId: ball.matchId,
        ballSeq: ball.seq,
      },
      {
        $setOnInsert: {
          matchId: ball.matchId,
          ballSeq: ball.seq,
          text,
          provider,
        },
      },
      {
        upsert: true,
        returnDocument: "after",
      }
    );

    // 6. Broadcast commentary
    io.to(`match:${ball.matchId}`).emit("commentary", {
      type: "commentary",
      matchId: ball.matchId,
      ballSeq: ball.seq,
      text: commentary.text,
      createdAt: commentary.createdAt,
    });
  } catch (error) {
    console.error(
      `Commentary generation failed for ball ${ball.seq}:`,
      error.message
    );
  }
};