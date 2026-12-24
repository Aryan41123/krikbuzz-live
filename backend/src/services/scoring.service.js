import mongoose from "mongoose";
import Match from "../models/Match.js";
import Ball from "../models/Ball.js";
import { evaluateOver } from "./prediction-evaluation.service.js";

export const recordDelivery = async (matchId, delivery) => {
  const session = await mongoose.startSession();

  try {
    let savedBall;

    await session.withTransaction(async () => {
      const match = await Match.findOne({ matchId }).session(session);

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
        (item) => item.number === match.currentInnings,
      );

      if (!innings || innings.isComplete) {
        const error = new Error("Innings is not active");
        error.statusCode = 400;
        throw error;
      }

      const {
        batterRuns = 0,
        extraType = "none",
        extraRuns = 0,
        isWicket = false,
        wicketType = null,
        dismissedBatter = null,
        batsman = "Batter",
        bowler = "Bowler",
      } = delivery;

      const validExtras = ["none", "wide", "noBall", "bye", "legBye"];

      if (
        !Number.isInteger(batterRuns) ||
        batterRuns < 0 ||
        !Number.isInteger(extraRuns) ||
        extraRuns < 0 ||
        !validExtras.includes(extraType)
      ) {
        const error = new Error("Invalid delivery data");
        error.statusCode = 400;
        throw error;
      }

      if ((extraType === "wide" || extraType === "noBall") && extraRuns < 1) {
        const error = new Error(
          "Wide and no-ball must include at least one penalty run",
        );
        error.statusCode = 400;
        throw error;
      }

      if ((extraType === "bye" || extraType === "legBye") && batterRuns !== 0) {
        const error = new Error(
          "Bye and leg-bye deliveries cannot have batter runs",
        );
        error.statusCode = 400;
        throw error;
      }

      if (isWicket && !wicketType) {
        const error = new Error("Wicket type is required");
        error.statusCode = 400;
        throw error;
      }

      const isLegal = !["wide", "noBall"].includes(extraType);
      const totalRuns = batterRuns + extraRuns;

      const seq = match.nextSeq;
      const over = Math.floor(innings.legalBalls / 6) + 1;
      const ballInOver = (innings.legalBalls % 6) + 1;

      const ball = await Ball.create(
        [
          {
            matchId,
            seq,
            innings: match.currentInnings,
            over,
            ballInOver,
            batsman,
            bowler,
            batterRuns,
            extraType,
            extraRuns,
            totalRuns,
            isLegal,
            isWicket,
            wicketType,
            dismissedBatter,
          },
        ],
        { session },
      );

      savedBall = ball[0];

      innings.runs += totalRuns;
      innings.extras += extraRuns;

      if (isWicket) {
        innings.wickets += 1;
      }

      if (isLegal) {
        innings.legalBalls += 1;
      }
      
      if (isLegal && innings.legalBalls % 6 === 0) {
        await evaluateOver({
          matchId,
          innings: match.currentInnings,
          over,
          session,
        });
      }

      match.nextSeq += 1;

      const maxLegalBalls = match.oversLimit * 6;

      if (innings.wickets >= 10 || innings.legalBalls >= maxLegalBalls) {
        innings.isComplete = true;
      }

      await match.save({ session });
    });

    return savedBall;
  } finally {
    await session.endSession();
  }
};
