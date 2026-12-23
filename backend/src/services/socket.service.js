
import Match from "../models/Match.js";
import Ball from "../models/Ball.js";

export const configureSocket = (io) => {
  io.on("connection", (socket) => {
    console.log("Socket connected:", socket.id);

    socket.on("match:join", async (data, acknowledge) => {
      try {
        const { matchId, since = 0 } = data || {};

        if (
          typeof matchId !== "string" ||
          !Number.isSafeInteger(since) ||
          since < 0
        ) {
          return acknowledge?.({
            ok: false,
            message: "Invalid matchId or sequence number",
          });
        }

        const match = await Match.findOne({ matchId }).lean();

        if (!match) {
          return acknowledge?.({
            ok: false,
            message: "Match not found",
          });
        }

        const room = `match:${matchId}`;

        // Join before fetching history so new deliveries
        // can be buffered while catch-up is in progress.
        await socket.join(room);

        socket.data.syncingMatchId = matchId;
        socket.data.pendingBalls = [];

        const missedBalls = await Ball.find({
          matchId,
          seq: { $gt: since },
        })
          .sort({ seq: 1 })
          .lean();

        const lastCatchupSeq =
          missedBalls.length > 0
            ? missedBalls[missedBalls.length - 1].seq
            : since;

        const pendingBalls = socket.data.pendingBalls
          .filter((ball) => ball.seq > lastCatchupSeq)
          .sort((a, b) => a.seq - b.seq);

        // Tell the client to process catch-up before live events.
        acknowledge?.({
          ok: true,
          matchId,
          balls: missedBalls,
        });

        for (const ball of pendingBalls) {
          socket.emit("ball", ball);
        }

        socket.data.pendingBalls = [];
        socket.data.syncingMatchId = null;
      } catch (error) {
        console.error("Socket match join failed:", error);

        acknowledge?.({
          ok: false,
          message: "Unable to join match",
        });
      }
    });

    socket.on("match:leave", async (matchId) => {
      if (typeof matchId === "string") {
        await socket.leave(`match:${matchId}`);
      }
    });

    socket.on("disconnect", () => {
      console.log("Socket disconnected:", socket.id);
    });
  });
};

// Broadcast a ball to connected clients.
// Clients synchronizing history buffer new deliveries.
export const broadcastBall = async (io, ball) => {
  const room = `match:${ball.matchId}`;
  const sockets = await io.in(room).fetchSockets();

  for (const socket of sockets) {
    if (socket.data.syncingMatchId === ball.matchId) {
      socket.data.pendingBalls.push(ball);
    } else {
      socket.emit("ball", ball);
    }
  }
};
