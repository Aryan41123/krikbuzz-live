
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";
import { configureSocket } from "./src/services/socket.service.js";
import { ensureDemoMatch, startSimulator } from "./src/services/simulator.service.js";
import commentaryRoutes from "./src/routes/commentary.routes.js";
import connectDB from "./src/config/db.js";
import authRoutes from "./src/routes/auth.routes.js";
import adminRoutes from "./src/routes/admin.routes.js";
import matchRoutes from "./src/routes/match.routes.js";
import chatRoutes from "./src/routes/chat.routes.js";
import askRoutes from "./src/routes/ask.routes.js";

dotenv.config();

const app = express();

app.set("trust proxy", 1);
app.use(helmet());

const allowedOrigins = [
  ...(process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(",").map((origin) => origin.trim())
    : []),
  "https://krikbuzz-live-szg2.onrender.com",
 
];

app.use(
  cors({
    origin: allowedOrigins,
  })
);

app.use(express.json());
app.use(morgan("dev"));

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});
app.use("/api/matches", askRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/matches", chatRoutes);
app.use("/api/matches", commentaryRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

app.use((error, req, res, next) => {
  console.error(error);

  res.status(error.statusCode || 500).json({
    message: error.statusCode
      ? error.message
      : "Internal server error",
  });
});

// Create HTTP server
const httpServer = http.createServer(app);

// Attach Socket.IO
const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
});

app.set("io", io);

// Configure Socket.IO handlers
configureSocket(io);

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing");
  }

  await connectDB();
  await ensureDemoMatch();

  const PORT = process.env.PORT || 5000;

  httpServer.listen(PORT, () => {
    console.log(`Krikbuzz API running on port ${PORT}`);
    startSimulator("demo", io);
  });
};

startServer().catch((error) => {
  console.error("Server startup failed:", error);
  process.exit(1);
});
