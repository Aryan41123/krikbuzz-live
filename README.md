# Krikbuzz Live

A real-time interactive cricket match centre built with **Next.js**, **Express**, **Socket.IO**, **MongoDB**, and the **Gemini API**.

## Features

- **Authentication & RBAC:** Signup/login with `bcryptjs` password hashing, JWT authentication, and `fan` / `admin` role-based access.
- **Cricket Scoring Engine:** Enforces legal deliveries, wides, no-balls, byes, leg-byes, wickets, overs calculation, run rate, and innings completion with MongoDB transactions on replica sets.
- **Real-Time Simulator & Replay:** Always-live T20 simulator with weighted cricket outcomes and Socket.IO streaming. Clients track sequence numbers (`seq`) and recover missed deliveries seamlessly on reconnect (`match:join` + `since` + `pendingBalls` buffering).
- **Over Predictions & Leaderboard:** Fans predict runs per over (`0-5`, `6-10`, `11+`), lock automatically once the over starts, and earn points (10 exact / 3 adjacent) on the live leaderboard.
- **Moderated Fan Chat:** Real-time match chat with AI moderation via Gemini before persisting or broadcasting.
- **AI Commentary & Ask the Match:** Asynchronous ball-by-ball AI commentary and a database-grounded Q&A assistant.
- **Responsive UI:** Mobile-first dark sports interface with Match Dashboard, Live Match Centre, Leaderboard, and Profile pages.

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Frontend | Next.js 16 (App Router), TypeScript, Tailwind CSS |
| Backend | Node.js, Express 5, Zod |
| Realtime | Socket.IO |
| Database | MongoDB, Mongoose |
| Auth | JWT, bcryptjs |
| AI | Google Gemini API (`@google/genai`) |
## Architecture

```mermaid
flowchart LR
    Client["Next.js Frontend"] -->|REST + JWT| API["Express API"]
    Client <-->|WebSocket| Socket["Socket.IO Server"]
    API --> Services["Scoring / Auth / Predictions / Chat / AI"]
    Socket --> Services
    Services --> DB[("MongoDB")]
    Services --> Gemini["Gemini API"]
```

## Project Structure

```plaintext
krikbuzz-live/
├── backend/
│   ├── server.js
│   ├── .env.example
│   └── src/
│       ├── config/        # MongoDB connection
│       ├── controllers/   # HTTP handlers
│       ├── middleware/    # JWT auth & Zod validation
│       ├── models/        # User, Match, Ball, Prediction, ChatMessage, Commentary
│       ├── routes/        # Express route definitions
│       ├── scripts/       # Demo match seed & socket test scripts
│       ├── services/      # Scoring, simulator, socket, predictions, AI
│       └── utils/         # Overs & run rate helpers
├── frontend/
│   ├── .env.example
│   └── src/
│       ├── app/           # /login, /signup, /dashboard, /matches/[id], /leaderboard, /profile
│       ├── components/    # Navbar, PredictionPanel, Leaderboard, ChatPanel, CommentaryPanel, AskMatchPanel
│       ├── context/       # AuthContext
│       ├── lib/           # API client & Socket.IO client
│       ├── services/      # Typed API service modules
│       └── types/         # Shared TypeScript interfaces
└── docs/
    └── api-documentation.md
```

## Local Setup

### Prerequisites
- Node.js 20.9+
- `pnpm` (or `npm`)
- MongoDB Atlas or local MongoDB

### 1. Backend
```powershell
cd backend
pnpm install
cp .env.example .env
# Fill in MONGODB_URI, JWT_SECRET, and GEMINI_API_KEY in backend/.env
pnpm run seed:demo
pnpm run dev
```
Backend runs on `http://localhost:5000` (`GET /api/health` returns `{ "status": "ok" }`).

### 2. Frontend
```powershell
cd frontend
pnpm install
cp .env.example .env.local
pnpm run dev
```
Frontend runs on `http://localhost:3000`.

### 3. Running the Live Simulator
Promote a user to `admin` in MongoDB (or use an admin token) and call:
```http
POST /api/matches/demo/simulate
Authorization: Bearer <admin_jwt>
Content-Type: application/json

{ "action": "start" }
```

## API Documentation

See [docs/api-documentation.md](./docs/api-documentation.md) for full REST and Socket.IO event details.
