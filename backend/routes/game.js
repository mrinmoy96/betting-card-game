const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const User = require('../models/User');
const GameSession = require('../models/GameSession');

const MAX_BET = 5000;
const WIN_MULTIPLIER = 3;

function generateRow() {
  const pool = Array.from({ length: 90 }, (_, i) => i + 10);
  return pool.sort(() => Math.random() - 0.5).slice(0, 5);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// POST /api/game/start
router.post('/start', auth, async (req, res) => {
  const { betAmount } = req.body;
  if (!betAmount || betAmount <= 0) return res.status(400).json({ msg: 'Invalid bet' });
  if (betAmount > MAX_BET) return res.status(400).json({ msg: `Max bet is ₹${MAX_BET}` });

  try {
    const user = await User.findById(req.user.id);
    if (user.wallet < betAmount) return res.status(400).json({ msg: 'Insufficient balance' });

    user.wallet -= Number(betAmount);
    await user.save();

    const numbers = generateRow();
    const row1 = shuffle(numbers);
    const row2 = shuffle(numbers);

    const session = new GameSession({ user: req.user.id, betAmount });
    await session.save();

    res.json({ sessionId: session._id, board: { row1, row2 }, wallet: user.wallet });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// POST /api/game/shuffle-board (anti-cheat)
router.post('/shuffle-board', auth, async (req, res) => {
  const { numbers, matchedPositions } = req.body;
  try {
    let row1 = shuffle(numbers);
    let row2 = shuffle(numbers);

    if (matchedPositions && matchedPositions.length) {
      matchedPositions.forEach(({ r1, r2, number }) => {
        row1[r1] = number;
        row2[r2] = number;
      });
    }

    res.json({ board: { row1, row2 } });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// POST /api/game/result
router.post('/result', auth, async (req, res) => {
  const { sessionId, matchedPairs } = req.body;
  try {
    const session = await GameSession.findById(sessionId);
    if (!session || session.user.toString() !== req.user.id) {
      return res.status(404).json({ msg: 'Session not found' });
    }

    const isWin = matchedPairs === 5;
    const winAmount = isWin ? session.betAmount * WIN_MULTIPLIER : 0;

    session.result = isWin ? 'win' : 'loss';
    session.winAmount = winAmount;
    session.matchedPairs = matchedPairs;
    await session.save();

    if (isWin) {
      await User.findByIdAndUpdate(req.user.id, { $inc: { wallet: winAmount } });
    }

    const user = await User.findById(req.user.id).select('wallet');
    res.json({ result: session.result, winAmount, wallet: user.wallet });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// GET /api/game/history
router.get('/history', auth, async (req, res) => {
  try {
    const sessions = await GameSession.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(20);
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;
