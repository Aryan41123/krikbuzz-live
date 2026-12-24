
import Match from "../models/Match.js";
import ChatMessage from "../models/ChatMessage.js";
import { moderateMessage } from "./moderation.service.js";

export const sendChatMessage = async ({
  matchId,
  user,
  text,
}) => {
  const matchExists = await Match.exists({
    matchId,
  });

  if (!matchExists) {
    const error = new Error("Match not found");
    error.statusCode = 404;
    throw error;
  }

  const approved = await moderateMessage(text);

  if (!approved) {
    const error = new Error(
      "Your message was rejected by chat moderation"
    );

    error.statusCode = 422;
    throw error;
  }

  const message = await ChatMessage.create({
    matchId,
    userId: user._id,
    username: user.name,
    text,
    moderationStatus: "approved",
  });

  return message;
};

export const getChatMessages = async (matchId) => {
  const matchExists = await Match.exists({ matchId });

  if (!matchExists) {
    const error = new Error("Match not found");
    error.statusCode = 404;
    throw error;
  }

  return ChatMessage.find({
    matchId,
    moderationStatus: "approved",
  })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
};
