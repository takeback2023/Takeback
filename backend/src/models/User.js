const mongoose = require('mongoose');
const bcryptjs  = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type:     String,
    required: [true, 'Name is required'],
    trim:     true,
  },
  email: {
    type:      String,
    required:  [true, 'Email is required'],
    unique:    true,
    lowercase: true,
    trim:      true,
  },
  phone: {
    type:     String,
    required: [true, 'Phone number is required'],
    trim:     true,
  },
  passwordHash: {
    type:     String,
    required: [true, 'Password is required'],
  },
  role: {
    type:    String,
    enum:    ['user', 'admin'],
    default: 'user',
  },
  walletBalance: {
    type:    Number,
    default: 200, // new users start with ₹200 so they can borrow right away
  },
  createdAt: {
    type:    Date,
    default: Date.now,
  },
});

// ─── Pre-save hook: hash password whenever it is modified ─────────────────────
// NOTE: In Mongoose 7+, async pre hooks must NOT call next() — the resolved
// Promise signals completion. Calling next() throws "next is not a function".
userSchema.pre('save', async function () {
  if (!this.isModified('passwordHash')) return;
  this.passwordHash = await bcryptjs.hash(this.passwordHash, 10);
});

// ─── Instance method: compare a plain-text candidate against the stored hash ──
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcryptjs.compare(candidatePassword, this.passwordHash);
};

module.exports = mongoose.model('User', userSchema);
