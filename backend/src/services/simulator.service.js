import Match from "../models/Match.js";
import { recordDelivery } from "./scoring.service.js";
import { broadcastBall } from "./socket.service.js";
import { generateAndBroadcastCommentary } from "./commentary.pipeline.js";

const activeSimulators = new Map();

const BASE_INTERVAL_MS = 6000;
const EXTRA_PAUSE_MS = 4000;
const JITTER_MS = 1500;

const BATTERS = [
  "Rohit Sharma",
  "Shubman Gill",
  "Virat Kohli",
  "Suryakumar Yadav",
  "KL Rahul",
  "Hardik Pandya",
  "Ravindra Jadeja",
  "Axar Patel",
  "Kuldeep Yadav",
  "Jasprit Bumrah",
  "Mohammed Siraj",
];

const BOWLERS = [
  "Mitchell Starc",
  "Pat Cummins",
  "Josh Hazlewood",
  "Adam Zampa",
  "Glenn Maxwell",
];

const WICKET_TYPES = ["caught", "bowled", "lbw"];

const WEIGHTED_OUTCOMES = [
  { weight: 32, batterRuns: 0, extraType: "none", extraRuns: 0 },
  { weight: 34, batterRuns: 1, extraType: "none", extraRuns: 0 },
  { weight: 10, batterRuns: 2, extraType: "none", extraRuns: 0 },
  { weight: 2, batterRuns: 3, extraType: "none", extraRuns: 0 },
  { weight: 12, batterRuns: 4, extraType: "none", extraRuns: 0 },
  { weight: 5, batterRuns: 6, extraType: "none", extraRuns: 0 },
  { weight: 4, batterRuns: 0, extraType: "wide", extraRuns: 1 },
  { weight: 1, batterRuns: 0, extraType: "noBall", extraRuns: 1 },
];

const pickWeightedOutcome = () => {
  const totalWeight = WEIGHTED_OUTCOMES.reduce((sum, o) => sum + o.weight, 0);
  let roll = Math.random() * totalWeight;

  for (const outcome of WEIGHTED_OUTCOMES) {
    roll -= outcome.weight;
    if (roll <= 0) return outcome;
  }

  return WEIGHTED_OUTCOMES[0];
};

const getNaturalDelivery = (innings) => {
  const outcome = pickWeightedOutcome();

  const isWicket =
    outcome.extraType === "none" &&
    outcome.batterRuns === 0 &&
    Math.random() < 0.14; // ~4.5% of all deliveries

  const currentOver = Math.floor(innings.legalBalls / 6);
  const bowler = BOWLERS[currentOver % BOWLERS.length];

  const batterIndex = Math.min(innings.wickets, BATTERS.length - 1);
  const nonStrikerIndex = Math.min(innings.wickets + 1, BATTERS.length - 1);
  const isOddSwap = innings.legalBalls % 2 === 1;
  const batsman = BATTERS[isOddSwap ? nonStrikerIndex : batterIndex];

  return {
    batterRuns: outcome.batterRuns,
    extraType: outcome.extraType,
    extraRuns: outcome.extraRuns,
    isWicket,
    wicketType: isWicket
      ? WICKET_TYPES[Math.floor(Math.random() * WICKET_TYPES.length)]
      : null,
    dismissedBatter: isWicket ? batsman : null,
    batsman,
    bowler,
  };
};

const getNextDelay = (ball) => {
  const jitter = Math.floor(Math.random() * JITTER_MS);
  const isEndOfOver = ball.isLegal && ball.ballInOver === 6;
  const pause = ball.isWicket || isEndOfOver ? EXTRA_PAUSE_MS : 0;

  return BASE_INTERVAL_MS + pause + jitter;
};

export const startSimulator = (matchId, io) => {
  if (activeSimulators.has(matchId)) {
    return false;
  }

  const state = { timer: null, stopped: false };

  activeSimulators.set(matchId, state);

  const runDelivery = async () => {
    if (state.stopped) return;

    let nextDelay = BASE_INTERVAL_MS;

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

      const ball = await recordDelivery(matchId, getNaturalDelivery(innings));

      await broadcastBall(io, ball.toObject());
      void generateAndBroadcastCommentary(ball, io);

      nextDelay = getNextDelay(ball);

      console.log(
        `Simulator: ${matchId} | seq ${ball.seq} | ${ball.totalRuns} runs`
      );
    } catch (error) {
      console.error("Simulator delivery failed:", error.message);
    }

    if (!state.stopped) {
      state.timer = setTimeout(runDelivery, nextDelay);
    }
  };

  // First delivery happens after a short natural buildup.
  state.timer = setTimeout(runDelivery, 3000);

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
