import mongoose from "mongoose";

const inningsSchema = new mongoose.Schema(
  {
    number: {
      type: Number,
      required: true,
    },

    battingTeamIndex: {
      type: Number,
      required: true,
    },

    bowlingTeamIndex: {
      type: Number,
      required: true,
    },

    runs: {
      type: Number,
      default: 0,
    },

    wickets: {
      type: Number,
      default: 0,
    },

    legalBalls: {
      type: Number,
      default: 0,
    },

    extras: {
      type: Number,
      default: 0,
    },

    isComplete: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      unique: true,
    },

    teams: [
      {
        name: { type: String, required: true },
        shortName: { type: String, required: true },
      },
    ],

    status: {
      type: String,
      enum: ["upcoming", "live", "completed"],
      default: "upcoming",
    },

    currentInnings: {
      type: Number,
      default: 1,
    },

    innings: {
      type: [inningsSchema],
      default: [],
    },

    nextSeq: {
      type: Number,
      default: 1,
    },

    oversLimit: {
      type: Number,
      default: 20,
    },
  },
  { timestamps: true }
);

const Match = mongoose.model("Match", matchSchema);

export default Match;