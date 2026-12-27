import Match from "../models/Match.js";
import Ball from "../models/Ball.js";
import Commentary from "../models/Commentary.js";
import { recordDelivery } from "./scoring.service.js";
import { broadcastBall } from "./socket.service.js";
import { generateAndBroadcastCommentary } from "./commentary.pipeline.js";

const activeSimulators = new Map();
const DELIVERY_INTERVAL_MS = 3000;

const BATTERS = ["Rohit Sharma", "Virat Kohli", "Suryakumar Yadav", "Hardik Pandya"];
const BOWLERS = ["Mitchell Starc", "Pat Cummins", "Josh Hazlewood", "Adam Zampa"];

// Covers all required outcomes: 0, 1, 2, 3, 4, 6, wide, noBall, and wickets.
const OUTCOMES = [
  { batterRuns: 0, extraType: "none", extraRuns: 0 },
  { batterRuns: 0, extraType: "none", extraRuns: 0 },
  { batterRuns: 1, extraType: "none", extraRuns: 0 },
  { batterRuns: 1, extraType: "none", extraRuns: 0 },
  { batterRuns: 2, extraType: "none", extraRuns: 0 },
  { batterRuns: 3, extraType: "none", extraRuns: 0 },
  { batterRuns: 4, extraType: "none", extraRuns: 0 },
  { batterRuns: 6, extraType: "none", extraRuns: 0 },
  { batterRuns: 0, extraType: "wide", extraRuns: 1 },
  { batterRuns: 0, extraType: "noBall", extraRuns: 1 },
];

export const syncDemoNextSeq = async () => {
  const [match, lastBall] = await Promise.all([
    Match.findOne({ matchId: "demo" }),
    Ball.findOne({ matchId: "demo" }).sort({ seq: -1 }).select("seq").lean(),
  ]);

  if (match && lastBall && match.nextSeq <= lastBall.seq) {
    match.nextSeq = lastBall.seq + 1;
    await match.save();
  }
};

export const ensureDemoMatch = async () => {
  const existing = await Match.findOne({ matchId: "demo" });
  if (existing) {
    await syncDemoNextSeq();
    return existing;
  }

  return Match.create({
    matchId: "demo",
    teams: [
      { name: "India", shortName: "IND" },
      { name: "Australia", shortName: "AUS" },
    ],
    status: "live",
    currentInnings: 1,
    oversLimit: 20,
    innings: [
      {
        number: 1,
        battingTeamIndex: 0,
        bowlingTeamIndex: 1,
        runs: 0,
        wickets: 0,
        legalBalls: 0,
        extras: 0,
        isComplete: false,
      },
    ],
    nextSeq: 1,
  });
};

const resetDemoMatch = async () => {
  await Promise.all([
    Ball.deleteMany({ matchId: "demo" }),
    Commentary.deleteMany({ matchId: "demo" }),
  ]);

  await Match.findOneAndUpdate(
    { matchId: "demo" },
    {
      status: "live",
      currentInnings: 1,
      nextSeq: 1,
      innings: [
        {
          number: 1,
          battingTeamIndex: 0,
          bowlingTeamIndex: 1,
          runs: 0,
          wickets: 0,
          legalBalls: 0,
          extras: 0,
          isComplete: false,
        },
      ],
    }
  );
};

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
      let match = await Match.findOne({ matchId }).lean();
      if (!match && matchId === "demo") {
        match = (await ensureDemoMatch()).toObject();
      }

      let innings = match?.innings.find((item) => item.number === match.currentInnings);

      if (!match || match.status !== "live" || !innings) {
        stopSimulator(matchId);
        return;
      }

      // Loop forever for the demo match when an innings finishes.
      if (innings.isComplete) {
        if (matchId === "demo") {
          await resetDemoMatch();
          match = await Match.findOne({ matchId }).lean();
          innings = match.innings[0];
        } else {
          stopSimulator(matchId);
          return;
        }
      }

      const ball = await recordDelivery(matchId, getRandomDelivery(innings));
      await broadcastBall(io, ball.toObject());
      void generateAndBroadcastCommentary(ball, io);

      console.log(`Simulator: ${matchId} | seq ${ball.seq} | ${ball.totalRuns} runs`);
    } catch (error) {
      // Log and self-heal if nextSeq ever fell behind existing balls.
      console.error("Simulator delivery failed:", error.message);
      if (error.code === 11000 && matchId === "demo") {
        await syncDemoNextSeq().catch(() => {});
      }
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
