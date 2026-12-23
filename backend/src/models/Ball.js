import mongoose from "mongoose";

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      index: true,
    },

    seq: {
      type: Number,
      required: true,
    },

    innings: {
      type: Number,
      required: true,
    },

    over: {
      type: Number,
      required: true,
    },

    ballInOver: {
      type: Number,
      required: true,
    },

    batsman: {
      type: String,
      default: "Batter",
    },

    bowler: {
      type: String,
      default: "Bowler",
    },

    batterRuns: {
      type: Number,
      default: 0,
    },

    extraType: {
      type: String,
      enum: ["none", "wide", "noBall", "bye", "legBye"],
      default: "none",
    },

    extraRuns: {
      type: Number,
      default: 0,
    },

    totalRuns: {
      type: Number,
      required: true,
    },

    isLegal: {
      type: Boolean,
      required: true,
    },

    isWicket: {
      type: Boolean,
      default: false,
    },

    wicketType: {
      type: String,
      default: null,
    },

    dismissedBatter: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

// A sequence number must be unique within a match.
ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });

const Ball = mongoose.model("Ball", ballSchema);

export default Ball;