# Krikbuzz Live — API & Socket.IO Documentation

Complete API reference for the Krikbuzz Live cricket application.

**Base URL:** `http://localhost:5000/api`

**Socket.IO URL:** `http://localhost:5000`

## Authentication

Protected routes require a JWT access token in the request header:

```http
Authorization: Bearer <jwt_token>
```

---

## 1. Health Check

| Method | Endpoint  | Authentication | Description         |
| ------ | --------- | -------------- | ------------------- |
| `GET`  | `/health` | Public         | Server health check |

**Example response:**

```json
{
  "status": "ok"
}
```

---

## 2. Authentication (`/auth`)

| Method | Endpoint       | Authentication | Request Body                |
| ------ | -------------- | -------------- | --------------------------- |
| `POST` | `/auth/signup` | Public         | `{ name, email, password }` |
| `POST` | `/auth/login`  | Public         | `{ email, password }`       |
| `GET`  | `/auth/me`     | Protected      | None                        |

### Signup

**Request:**

```json
{
  "name": "Aryan",
  "email": "aryan@example.com",
  "password": "your_password"
}
```

### Login

**Request:**

```json
{
  "email": "aryan@example.com",
  "password": "your_password"
}
```

### Get Current User

Returns the authenticated user's profile.

---

## 3. Admin (`/admin`)

| Method | Endpoint           | Authentication | Description                |
| ------ | ------------------ | -------------- | -------------------------- |
| `GET`  | `/admin/dashboard` | Admin          | Verifies admin role access |

Only users with the `admin` role can access this endpoint.

---

## 4. Matches, Scoring & Simulator (`/matches`)

| Method | Endpoint                     | Authentication | Description                                      |
| ------ | ---------------------------- | -------------- | ------------------------------------------------ |
| `GET`  | `/matches`                   | Public         | List matches with computed `overs` and `runRate` |
| `GET`  | `/matches/:id/balls?since=0` | Public         | Fetch deliveries with `seq > since`              |
| `POST` | `/matches/:id/balls`         | Admin          | Record a cricket delivery                        |
| `POST` | `/matches/:id/simulate`      | Admin          | Start or stop the match simulator                |

### Record a Delivery

**Endpoint:** `POST /matches/:id/balls`

**Request body:**

```json
{
  "batterRuns": 4,
  "extraType": "none",
  "extraRuns": 0,
  "isWicket": false,
  "wicketType": null,
  "batsman": "Virat Kohli",
  "bowler": "Pat Cummins"
}
```

### Simulator

**Endpoint:** `POST /matches/:id/simulate`

Start simulator:

```json
{
  "action": "start"
}
```

Stop simulator:

```json
{
  "action": "stop"
}
```

Both operations require admin authentication.

---

## 5. Predictions & Leaderboard

| Method | Endpoint                   | Authentication | Description                         |
| ------ | -------------------------- | -------------- | ----------------------------------- |
| `POST` | `/matches/:id/predictions` | Protected      | Submit an over prediction           |
| `GET`  | `/matches/:id/leaderboard` | Public         | Retrieve ranked predictor standings |

### Submit Prediction

**Endpoint:** `POST /matches/:id/predictions`

**Request body:**

```json
{
  "innings": 1,
  "over": 5,
  "bucket": "6-10"
}
```

Supported prediction buckets:

- `0-5`
- `6-10`
- `11+`

**Scoring system:**

| Prediction result    | Points |
| -------------------- | -----: |
| Exact prediction     |     10 |
| Adjacent prediction  |      3 |
| Incorrect prediction |      0 |

Predictions are locked once the over starts. Each user can submit one prediction per over.

---

## 6. Fan Chat, AI Commentary & Ask the Match

| Method | Endpoint                          | Authentication | Description                            |
| ------ | --------------------------------- | -------------- | -------------------------------------- |
| `GET`  | `/matches/:id/chat`               | Public         | Fetch recent approved chat messages    |
| `POST` | `/matches/:id/chat`               | Protected      | Send an AI-moderated chat message      |
| `GET`  | `/matches/:id/commentary?since=0` | Public         | Fetch AI-generated ball commentary     |
| `POST` | `/matches/:id/ask`                | Protected      | Ask a database-grounded match question |

### Send Chat Message

**Endpoint:** `POST /matches/:id/chat`

**Request body:**

```json
{
  "text": "What a brilliant boundary!"
}
```

- Messages are checked using AI moderation.
- Rejected messages return HTTP `422`.
- Rate-limited requests return HTTP `429`.

### Fetch AI Commentary

**Endpoint:**

```http
GET /matches/demo/commentary?since=0
```

Returns commentary records with `ballSeq > since`.

### Ask the Match

**Endpoint:** `POST /matches/:id/ask`

**Request body:**

```json
{
  "question": "Who is the top scorer in this innings?"
}
```

The AI generates answers using available match data and avoids inventing unsupported match facts.

---

## 7. Socket.IO Real-Time Communication

**Connection URL:**

```text
http://localhost:5000
```

### Client → Server Events

| Event         | Payload              | Description                                     |
| ------------- | -------------------- | ----------------------------------------------- |
| `match:join`  | `{ matchId, since }` | Join a match room and recover missed deliveries |
| `match:leave` | `matchId`            | Leave a match room                              |

**Join match example:**

```js
socket.emit(
  "match:join",
  {
    matchId: "demo",
    since: 10,
  },
  (response) => {
    console.log(response);
  },
);
```

**Acknowledgement example:**

```json
{
  "ok": true,
  "matchId": "demo",
  "balls": []
}
```

The acknowledgement contains missed deliveries after the supplied sequence number.

### Server → Client Events

| Event          | Description                                     |
| -------------- | ----------------------------------------------- |
| `ball`         | Broadcast whenever a new delivery is recorded   |
| `commentary`   | Broadcast when AI-generated commentary is ready |
| `chat:message` | Broadcast when an approved fan message is saved |

**Ball event example:**

```json
{
  "seq": 11,
  "over": 2,
  "ballInOver": 5,
  "totalRuns": 4
}
```

**Commentary event example:**

```json
{
  "type": "commentary",
  "matchId": "demo",
  "ballSeq": 11,
  "text": "Beautifully timed! The batter finds the gap for four.",
  "createdAt": "2026-12-26T12:00:00.000Z"
}
```

**Chat event example:**

```json
{
  "matchId": "demo",
  "username": "Aryan",
  "text": "What a brilliant shot!"
}
```

---

## 8. HTTP Status Codes

| Status Code | Meaning                                   |
| ----------- | ----------------------------------------- |
| `200`       | Request successful                        |
| `201`       | Resource created successfully             |
| `400`       | Invalid request data                      |
| `401`       | Authentication required or invalid token  |
| `403`       | Insufficient permissions                  |
| `404`       | Resource not found                        |
| `409`       | Resource conflict or duplicate submission |
| `422`       | AI moderation rejected the message        |
| `429`       | Rate limit exceeded                       |
| `500`       | Internal server error                     |

---

## 9. Technology Stack

| Layer                   | Technology                               |
| ----------------------- | ---------------------------------------- |
| Frontend                | Next.js, React, TypeScript, Tailwind CSS |
| Backend                 | Node.js, Express.js                      |
| Database                | MongoDB, Mongoose                        |
| Authentication          | JWT, bcryptjs                            |
| Real-time communication | Socket.IO                                |
| AI integration          | Google Gemini                            |
| Validation              | Zod                                      |
| API testing             | Postman                                  |

---

**Project:** Krikbuzz Live  
**Documentation:** API & Socket.IO Reference  
**Version:** 1.0.0
