# Krikbuzz Live — System Architecture

## 1. Overview

**Krikbuzz Live** is structured as a **modular monolith** with two decoupled applications inside one repository:
- **Frontend (`frontend/`):** Next.js (App Router, TypeScript, Tailwind CSS) handling routing, authentication state, and real-time UI updates.
- **Backend (`backend/`):** Node.js, Express 5, Mongoose, Socket.IO, and the Google Gemini API handling business logic, persistence, WebSocket broadcasting, and AI pipelines.

---

## 2. High-Level Component Diagram

```mermaid
flowchart LR
    User["User Browser (Next.js)"] -->|HTTPS REST + JWT| Express["Express API Server"]
    User <-->|WebSocket| Socket["Socket.IO Server"]

    subgraph Backend ["Express + Socket.IO Backend"]
        Middleware["JWT Auth & Zod Validation"]
        Scoring["Scoring Engine"]
        Simulator["Live T20 Simulator"]
        Predictions["Prediction & Evaluation"]
        Chat["Moderated Fan Chat"]
        AI["AI Commentary & Ask the Match"]
    end

    Express --> Middleware --> Scoring
    Middleware --> Predictions
    Middleware --> Chat
    Middleware --> AI
    Simulator --> Scoring
    Scoring -->|broadcastBall| Socket
    AI -->|commentary event| Socket
    Chat -->|chat:message event| Socket

    Scoring --> Mongo[("MongoDB Atlas")]
    Predictions --> Mongo
    Chat --> Mongo
    AI --> Mongo
    Chat --> Gemini["Gemini API"]
    AI --> Gemini
```

---

## 3. Core Data Flows

### A. Live Delivery, Commentary & Over Evaluation

```mermaid
sequenceDiagram
    participant Sim as Simulator / Admin
    participant Score as scoring.service
    participant Eval as prediction-evaluation
    participant DB as MongoDB
    participant IO as Socket.IO
    participant AI as commentary.pipeline
    participant Client as Next.js Client

    Sim->>Score: recordDelivery(matchId, delivery)
    Score->>DB: Save Ball (seq) & Update Match
    opt 6th legal ball of over
        Score->>Eval: evaluateOver(matchId, innings, over)
        Eval->>DB: Update Prediction points & evaluated=true
    end
    Score-->>IO: broadcastBall(ball)
    IO-->>Client: emit "ball"
    Score-->>AI: generateAndBroadcastCommentary(ball) [async]
    AI->>DB: Save Commentary (ballSeq)
    AI-->>IO: emit "commentary"
    IO-->>Client: emit "commentary"
```

### B. WebSocket Reconnection & Missed-Ball Recovery
1. The client tracks `lastSeq` for the highest `Ball.seq` it has processed.
2. On connect or reconnect, the client emits `match:join` with `{ matchId, since: lastSeq }`.
3. `socket.service.js` joins room `match:<matchId>` **before** querying MongoDB, sets `socket.data.syncingMatchId = matchId`, and buffers any incoming live deliveries into `socket.data.pendingBalls`.
4. The server queries `Ball.find({ matchId, seq: { $gt: since } }).sort({ seq: 1 })` and returns them in the `match:join` acknowledgement callback.
5. Any buffered `pendingBalls` with `seq > lastCatchupSeq` are flushed immediately, guaranteeing zero gaps and zero duplicates.

### C. Over Predictions & Locking
- Fans submit predictions (`"0-5"`, `"6-10"`, `"11+"`) via `POST /api/matches/:id/predictions`.
- `prediction.service.js` checks `Ball.exists({ matchId, innings, over: expectedOver })` and rejects with `409` if any delivery (including wides or no-balls) has started that over.
- Once the 6th legal ball of that over is recorded, `evaluateOver` awards **10 points** for an exact bucket match and **3 points** for an adjacent bucket.

### D. AI Moderation & Grounded Assistant
- **Fan Chat (`moderation.service.js`):** Every chat message is classified by Gemini (`gemini-3.5-flash-lite`) before saving. Rejected messages return `422` and are never persisted or broadcast.
- **Ask the Match (`ask.service.js`):** Loads the current `Match` and recent `Ball` records from MongoDB and instructs Gemini to answer strictly from that context.

---

## 4. Database Collections & Key Indexes

| Collection | Purpose | Key Indexes |
| :--- | :--- | :--- |
| `users` | Accounts & roles (`fan`, `admin`) | `email` (unique) |
| `matches` | Match metadata, `innings[]`, `nextSeq` | `matchId` (unique) |
| `balls` | Append-only ball-by-ball log | `{ matchId: 1, seq: 1 }` (unique) |
| `predictions` | User over-run predictions & points | `{ matchId: 1, userId: 1, innings: 1, over: 1 }` (unique) |
| `chatmessages` | Approved fan chat messages | `matchId`, `createdAt` |
| `commentaries` | AI-generated ball commentary | `{ matchId: 1, ballSeq: 1 }` (unique) |

---

## 5. Deployment Topology

- **Frontend:** Vercel (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`)
- **Backend:** Render (`PORT`, `CLIENT_URL`, `MONGODB_URI`, `DB_NAME`, `JWT_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL`)
- **Database:** MongoDB Atlas (replica set enabling multi-document transactions in `scoring.service.js`)
