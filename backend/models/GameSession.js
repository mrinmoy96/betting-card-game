const mongoose = require('mongoose');

const GameSessionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  betAmount: { type: Number, required: true },
  result: { type: String, enum: ['win', 'loss', 'pending'], default: 'pending' },
  winAmount: { type: Number, default: 0 },
  matchedPairs: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('GameSession', GameSessionSchema);
