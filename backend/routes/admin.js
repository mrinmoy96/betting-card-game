const express = require('express');
const router = express.Router();
const { adminAuth } = require('../middleware/auth');
const User = require('../models/User');
const WithdrawalRequest = require('../models/WithdrawalRequest');

// GET /api/admin/users
router.get('/users', adminAuth, async (req, res) => {
  try {
    const users = await User.find({ role: 'user' }).select('-password');
    res.json(users);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// PUT /api/admin/user/:id/balance
router.put('/user/:id/balance', adminAuth, async (req, res) => {
  try {
    const { wallet } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { wallet }, { new: true }).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// GET /api/admin/withdrawals
router.get('/withdrawals', adminAuth, async (req, res) => {
  try {
    const requests = await WithdrawalRequest.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// PUT /api/admin/withdrawal/:id
router.put('/withdrawal/:id', adminAuth, async (req, res) => {
  try {
    const { status } = req.body;
    const request = await WithdrawalRequest.findByIdAndUpdate(req.params.id, { status }, { new: true });

    if (status === 'rejected') {
      await User.findByIdAndUpdate(request.user, { $inc: { wallet: request.amount } });
    }

    res.json(request);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;
