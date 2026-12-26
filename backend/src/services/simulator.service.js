import Match from "../models/Match.js";
import { recordDelivery } from "./scoring.service.js";
import { broadcastBall } from "./socket.service.js";
import { generateAndBroadcastCommentary } from "./commentary.pipeline.js";

const activeSimulators = new Map();
const DELIVERY_INTERVAL_MS = 5000;

const BATTERS = ["Rohit Sharma", "Virat Kohli", "Suryakumar Yadav", "Hardik Pandya"];
const BOWLERS = ["Mitchell Starc", "Pat Cummins", "Josh Hazlewood", "Adam Zampa"];

// Weighted pool for realistic T20 scoring (mostly 0s, 1s, 2s, occasional 4/6, rare extras).
const OUTCOMES = [
  { batterRuns: 0, extraType: "none", extraRuns: 0 },
  { batterRuns: 0, extraType: "none", extraRuns: 0 },
  { batterRuns: 0, extraType: "none", extraRuns: 0 },
  { batterRuns: 1, extraType: "none", extraRuns: 0 },
  { batterRuns: 1, extraType: "none", extraRuns: 0 },
  { batterRuns: 1, extraType: "none", extraRuns: 0 },
  { batterRuns: 2, extraType: "none", extraRuns: 0 },
  { batterRuns: 4, extraType: "none", extraRuns: 0 },
  { batterRuns: 6, extraType: "none", extraRuns: 0 },
  { batterRuns: 0, extraType: "wide", extraRuns: 1 },
];

const getRandomDelivery = (innings) => {
  const outcome = OUTCOMES[Math.floor(Math.random() * OUTCOMES.length)];
  const isWicket = outcome.extraType === "none" && outcome.batterRuns === 0 && Math.random() < 0.15;

  const batsman = BATTERS[innings.wickets % BATTERS.length];
  const bowler = BOWLERS[Math.floor(innings.legalBalls / 6) % BOWLERS.length];

  return {
    ...outcome,
    isWicket,
    wicketType: isWicket ? "bowled" : null,
    dismissedBatter: isWicket ? batsman : null,
    batsman,
    bowler,
  };
};

export const startSimulator = (matchId, io) => {
  if (activeSimulators.has(matchId)) return false;

  const runDelivery = async () => {
    try {
      const match = await Match.findOne({ matchId }).lean();
      const innings = match?.innings.find((item) => item.number === match.currentInnings);

      if (!match || match.status !== "live" || !innings || innings.isComplete) {
        stopSimulator(matchId);
        return;
      }

      const ball = await recordDelivery(matchId, getRandomDelivery(innings));
      await broadcastBall(io, ball.toObject());
      void generateAndBroadcastCommentary(ball, io);

      console.log(`Simulator: ${matchId} | seq ${ball.seq} | ${ball.totalRuns} runs`);
    } catch (error) {
      console.error("Simulator delivery failed:", error.message);
    }
  };

  const timer = setInterval(runDelivery, DELIVERY_INTERVAL_MS);
  activeSimulators.set(matchId, timer);

  console.log(`Simulator started for ${matchId}`);
  return true;
};

export const stopSimulator = (matchId) => {
  const timer = activeSimulators.get(matchId);
  if (!timer) return false;

  clearInterval(timer);
  activeSimulators.delete(matchId);

  console.log(`Simulator stopped for ${matchId}`);
  return true;
};
