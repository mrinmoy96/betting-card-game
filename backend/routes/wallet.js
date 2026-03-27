const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const User = require('../models/User');
const WithdrawalRequest = require('../models/WithdrawalRequest');

// GET /api/wallet
router.get('/', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('wallet totalDeposited');
    res.json(user);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// POST /api/wallet/deposit
router.post('/deposit', auth, async (req, res) => {
  const { amount } = req.body;
  if (!amount || amount <= 0) return res.status(400).json({ msg: 'Invalid amount' });
  try {
    const user = await User.findById(req.user.id);
    user.wallet += Number(amount);
    user.totalDeposited += Number(amount);
    await user.save();
    res.json({ wallet: user.wallet, totalDeposited: user.totalDeposited });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// POST /api/wallet/withdraw-request
router.post('/withdraw-request', auth, async (req, res) => {
  const { amount, upiId } = req.body;
  try {
    const user = await User.findById(req.user.id);
    if (amount > user.wallet) return res.status(400).json({ msg: 'Insufficient balance' });

    user.wallet -= Number(amount);
    await user.save();

    const request = new WithdrawalRequest({ user: req.user.id, amount, upiId });
    await request.save();
    res.json({ msg: 'Withdrawal request submitted', wallet: user.wallet });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;
