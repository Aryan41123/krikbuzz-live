import {
  sendChatMessage,
  getChatMessages,
} from "../services/chat.service.js";

export const createChatMessage = async (req, res, next) => {
  try {
    const message = await sendChatMessage({
      matchId: req.params.id,
      user: req.user,
      text: req.body.text,
    });

    const io = req.app.get("io");

    io.to(`match:${req.params.id}`).emit(
      "chat:message",
      message.toObject()
    );

    res.status(201).json({
      message: "Chat message sent",
      data: message,
    });
  } catch (error) {
    next(error);
  }
};

export const fetchChatMessages = async (req, res, next) => {
  try {
    const messages = await getChatMessages(req.params.id);

    res.status(200).json({
      messages: messages.reverse(),
    });
  } catch (error) {
    next(error);
  }
};