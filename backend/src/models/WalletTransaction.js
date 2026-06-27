const mongoose = require('mongoose');

const walletTransactionSchema = new mongoose.Schema({
  userId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'User',
    required: [true, 'User ID is required'],
  },
  type: {
    type:     String,
    enum:     ['credit', 'debit'],
    required: [true, 'Transaction type is required'],
  },
  amount: {
    type:     Number,
    required: [true, 'Transaction amount is required'],
  },
  remarks: {
    type:    String,
    default: '',
  },
  timestamp: {
    type:    Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('WalletTransaction', walletTransactionSchema);
