
import Match from "../models/Match.js";
import { recordDelivery } from "./scoring.service.js";
import { broadcastBall } from "./socket.service.js";
import { generateAndBroadcastCommentary } from "./commentary.pipeline.js";

const activeSimulators = new Map();
const DELIVERY_INTERVAL = 3000;

const getRandomDelivery = () => {
  const outcomes = [
    { batterRuns: 0, extraType: "none", extraRuns: 0 },
    { batterRuns: 1, extraType: "none", extraRuns: 0 },
    { batterRuns: 2, extraType: "none", extraRuns: 0 },
    { batterRuns: 3, extraType: "none", extraRuns: 0 },
    { batterRuns: 4, extraType: "none", extraRuns: 0 },
    { batterRuns: 6, extraType: "none", extraRuns: 0 },
    { batterRuns: 0, extraType: "wide", extraRuns: 1 },
    { batterRuns: 0, extraType: "noBall", extraRuns: 1 },
  ];

  const outcome =
    outcomes[Math.floor(Math.random() * outcomes.length)];

  const isWicket =
    outcome.extraType === "none" &&
    Math.random() < 0.08;

  return {
    ...outcome,
    isWicket,
    wicketType: isWicket ? "bowled" : null,
    dismissedBatter: isWicket ? "Demo Batter" : null,
    batsman: "Demo Batter",
    bowler: "Demo Bowler",
  };
};

export const startSimulator = (matchId, io) => {
  if (activeSimulators.has(matchId)) {
    return false;
  }

  const state = { timer: null, stopped: false };

  activeSimulators.set(matchId, state);

  const runDelivery = async () => {
    if (state.stopped) return;

    try {
      const match = await Match.findOne({ matchId }).lean();

      if (!match || match.status !== "live") {
        stopSimulator(matchId);
        return;
      }

      const innings = match.innings.find(
        (item) => item.number === match.currentInnings
      );

      if (!innings || innings.isComplete) {
        stopSimulator(matchId);
        return;
      }

      const ball = await recordDelivery(
        matchId,
        getRandomDelivery()
      );

      await broadcastBall(io, ball.toObject());
      void generateAndBroadcastCommentary(ball, io);

      console.log(
        `Simulator: ${matchId} | seq ${ball.seq} | ${ball.totalRuns} runs`
      );
    } catch (error) {
      console.error("Simulator delivery failed:", error.message);
    }

    if (!state.stopped) {
      state.timer = setTimeout(runDelivery, DELIVERY_INTERVAL);
    }
  };

  // First delivery happens after three seconds.
  state.timer = setTimeout(runDelivery, DELIVERY_INTERVAL);

  console.log(`Simulator started for ${matchId}`);

  return true;
};

export const stopSimulator = (matchId) => {
  const state = activeSimulators.get(matchId);

  if (!state) return false;

  state.stopped = true;
  clearTimeout(state.timer);
  activeSimulators.delete(matchId);

  console.log(`Simulator stopped for ${matchId}`);

  return true;
};
