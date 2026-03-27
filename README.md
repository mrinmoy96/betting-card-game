# BetCards - Betting Card Match Game

A full-stack betting card game with React.js frontend, Node.js backend, and MongoDB.

## Project Structure

```
betting-card-game/
├── backend/         → Node.js + Express + MongoDB
└── frontend/        → React.js + Vite
```

---

## Setup Instructions

### 1. Backend Setup

```bash
cd backend
npm install
```

Edit `.env` and fill in your credentials:
```
PORT=5000
MONGO_URI=your_mongodb_connection_string_here
JWT_SECRET=your_secret_key_here
```

Start the backend:
```bash
npm run dev    # development (with nodemon)
npm start      # production
```

Backend runs at: http://localhost:5000

---

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: http://localhost:3000

> If your backend runs on a different port, update `frontend/src/api/axios.js` baseURL.

---

## Creating an Admin Account

After registering a normal user, update their role in MongoDB:

```js
db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })
```

Admin users will see the "Admin" link in the navbar.

---

## Game Rules

- 10 cards displayed in 2 rows (5 cards each)
- Both rows contain the same 5 numbers in different positions
- Select one card from Row 1 and one from Row 2
- If numbers match → cards stay open (matched!)
- If numbers don't match → cards flip back AND reshuffle (anti-cheat)
- Cards also auto-shuffle every 3 seconds even when idle
- Match all 5 pairs to win 3× your bet

## Betting Rules

- Minimum bet: ₹1
- Maximum bet: ₹5000
- Win = 3× bet amount (e.g. ₹100 bet → ₹300 return)

---

## API Endpoints

### Auth
- `POST /api/auth/register` — Register new user
- `POST /api/auth/login` — Login

### Wallet
- `GET /api/wallet` — Get balance
- `POST /api/wallet/deposit` — Add money
- `POST /api/wallet/withdraw-request` — Request withdrawal

### Game
- `POST /api/game/start` — Start game, place bet
- `POST /api/game/shuffle-board` — Reshuffle board (anti-cheat)
- `POST /api/game/result` — Submit game result
- `GET /api/game/history` — Get last 20 games

### Admin (requires admin role)
- `GET /api/admin/users` — List all users
- `PUT /api/admin/user/:id/balance` — Adjust user balance
- `GET /api/admin/withdrawals` — List withdrawal requests
- `PUT /api/admin/withdrawal/:id` — Approve/reject withdrawal

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React.js, React Router, Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Auth | JWT (JSON Web Tokens) |
| Build Tool | Vite |
