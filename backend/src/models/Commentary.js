import mongoose from "mongoose";

const commentarySchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      index: true,
    },

    ballSeq: {
      type: Number,
      required: true,
    },

    text: {
      type: String,
      required: true,
      maxlength: 500,
    },

    provider: {
      type: String,
      default: "gemini",
    },
  },
  {
    timestamps: true,
  }
);

commentarySchema.index(
  { matchId: 1, ballSeq: 1 },
  { unique: true }
);

const Commentary =
  mongoose.models.Commentary ||
  mongoose.model("Commentary", commentarySchema);

export default Commentary;