const mongoose = require('mongoose');

// ─── Admin auto-seed ──────────────────────────────────────────────────────────
/**
 * If no admin user exists in the database, create a default one.
 * This runs once after every successful connection so the app is always
 * bootstrapped with at least one admin account.
 */
const seedAdmin = async () => {
  // Lazy-require to avoid circular dependency at module load time
  const User = require('../models/User');

  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) {
    console.log('✅ Admin already exists, skipping seed');
    return;
  }

  await User.create({
    name:         'Admin Operator',
    email:        'admin@takeback.com',
    passwordHash: 'admin123',   // pre-save hook will hash this automatically
    phone:        '9999999999',
    role:         'admin',
    walletBalance: 999,
  });

  console.log('🌱 Default admin seeded: admin@takeback.com / admin123');
};

// ─── Main connection function ─────────────────────────────────────────────────
/**
 * @desc  Establish a connection to MongoDB using the URI in MONGO_URI env var.
 *        Exits the process with code 1 if the connection fails.
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

    // Seed default admin after a confirmed connection
    await seedAdmin();
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
