// ─── Seed Test Data Script ────────────────────────────────────────────────────
// Usage: npm run seed   (or: node scripts/seedTestData.js)
// 
// Creates:
//   - 3 smart cups: CUP-001, CUP-002, CUP-003
//   - 1 regular test user: user@takeback.com / user123
//   - Confirms admin exists (already seeded by db.js)
//
// Safe to re-run — skips any records that already exist.
// ─────────────────────────────────────────────────────────────────────────────

require('dotenv').config();

const mongoose = require('mongoose');
const User     = require('../src/models/User');
const Cup      = require('../src/models/Cup');

const { generateQRCodeDataURL } = require('../src/services/qrService');

const CUPS_TO_SEED = ['CUP-001', 'CUP-002', 'CUP-003', 'CUP-004', 'CUP-005'];

const TEST_USER = {
  name:         'Test User',
  email:        'user@takeback.com',
  passwordHash: 'user123',    // pre-save hook hashes this
  phone:        '9876543210',
  role:         'user',
  walletBalance: 500,          // enough to borrow cups (₹150 each)
};

const ADMIN_USER = {
  name:         'Admin Operator',
  email:        'admin@takeback.com',
  passwordHash: 'admin123',
  phone:        '9999999999',
  role:         'admin',
  walletBalance: 999,
};

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // ── 1. Seed admin user ────────────────────────────────────────────────────
    const existingAdmin = await User.findOne({ email: ADMIN_USER.email });
    if (existingAdmin) {
      console.log('⏭️  Admin already exists — skipping');
    } else {
      await User.create(ADMIN_USER);
      console.log('🌱 Admin seeded: admin@takeback.com / admin123');
    }

    // ── 2. Seed test user ─────────────────────────────────────────────────────
    const existingUser = await User.findOne({ email: TEST_USER.email });
    if (existingUser) {
      console.log('⏭️  Test user already exists — skipping');
    } else {
      await User.create(TEST_USER);
      console.log('🌱 Test user seeded: user@takeback.com / user123');
    }

    // ── 3. Seed cups ──────────────────────────────────────────────────────────
    for (const cupId of CUPS_TO_SEED) {
      const existing = await Cup.findOne({ cupId });
      if (existing) {
        console.log(`⏭️  Cup ${cupId} already exists — skipping`);
        continue;
      }

      console.log(`🔄 Generating QR code for ${cupId}...`);
      const qrCodeUrl = await generateQRCodeDataURL(cupId);
      await Cup.create({ cupId, qrCodeUrl, status: 'Available' });
      console.log(`✅ Cup ${cupId} registered with QR code`);
    }

    console.log('\n🎉 Seed complete! Test credentials:');
    console.log('   Admin  → admin@takeback.com  / admin123');
    console.log('   User   → user@takeback.com   / user123');
    console.log('\n   Cups available: ' + CUPS_TO_SEED.join(', '));
    console.log('   Visit /cup/CUP-001 to borrow a cup');
    console.log('   Visit /admin for the admin dashboard');

  } catch (err) {
    console.error('❌ Seed error:', err.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

seed();
