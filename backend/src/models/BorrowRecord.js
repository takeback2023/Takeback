const mongoose = require('mongoose');

const borrowRecordSchema = new mongoose.Schema({
  userId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'User',
    required: [true, 'User ID is required'],
  },
  userName: {
    type:     String,
    required: [true, 'User name is required'],
    // Denormalized for fast admin log display — avoids a populate() on every list query
  },
  cupId: {
    type:     String,
    required: [true, 'Cup ID is required'],
  },
  status: {
    type:    String,
    enum:    ['Borrowed', 'Return Requested', 'Returned'],
    default: 'Borrowed',
  },
  borrowedAt: {
    type:    Date,
    default: Date.now,
  },
  returnedAt: {
    type:    Date,
    default: null,
  },
  adminRemarks: {
    type:    String,
    default: '',
  },
});

module.exports = mongoose.model('BorrowRecord', borrowRecordSchema);
