
const messageAttempts = new Map();

const WINDOW_MS = 10 * 1000;
const MAX_MESSAGES = 5;

export const chatRateLimit = (req, res, next) => {
  const userId = req.user._id.toString();
  const now = Date.now();

  const previousAttempts = messageAttempts.get(userId) || [];

  const recentAttempts = previousAttempts.filter(
    (timestamp) => now - timestamp < WINDOW_MS
  );

  if (recentAttempts.length >= MAX_MESSAGES) {
    return res.status(429).json({
      message: "You can send only 5 messages every 10 seconds",
    });
  }

  recentAttempts.push(now);
  messageAttempts.set(userId, recentAttempts);

  next();
};
