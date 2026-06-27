// ─── Load env from backend root ───────────────────────────────────────────────
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const QRCode   = require('qrcode');
const fs       = require('fs');
const path     = require('path');

const Cup = require('../src/models/Cup');

// ─── Parse CLI arguments ──────────────────────────────────────────────────────
const args = process.argv.slice(2);

const getArg = (flag, fallback) => {
  const match = args.find(a => a.startsWith(`--${flag}=`));
  return match ? match.split('=')[1] : fallback;
};

const COUNT    = parseInt(getArg('count',    '10'),  10);
const PREFIX   = getArg('prefix',   'CUP').toUpperCase();
const START    = parseInt(getArg('start',    '1'),   10);
const BASE_URL = getArg('base-url', process.env.BASE_URL || 'http://localhost:5173');

// ─── Output directory ─────────────────────────────────────────────────────────
const OUTPUT_DIR = path.join(__dirname, 'output');
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

// ─── Main ─────────────────────────────────────────────────────────────────────
const main = async () => {
  try {
    // 1. Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ MongoDB Connected\n`);

    console.log(`📋 Config:`);
    console.log(`   Prefix   : ${PREFIX}`);
    console.log(`   Count    : ${COUNT}`);
    console.log(`   Start    : ${START}`);
    console.log(`   Base URL : ${BASE_URL}`);
    console.log(`   Output   : ${OUTPUT_DIR}\n`);

    let created = 0;
    let skipped = 0;

    // 2. Loop and generate
    for (let i = START; i < START + COUNT; i++) {
      const cupId   = `${PREFIX}-${String(i).padStart(3, '0')}`; // e.g. CUP-001
      const qrUrl   = `${BASE_URL}/cup/${cupId}`;
      const pngPath = path.join(OUTPUT_DIR, `${cupId}.png`);

      // Check for existing cup
      const existing = await Cup.findOne({ cupId });
      if (existing) {
        console.log(`⏭  Skipped ${cupId} (already exists)`);
        skipped++;
        continue;
      }

      // Generate QR as base64 data URL (stored in DB)
      const dataUrl = await QRCode.toDataURL(qrUrl, {
        width:                400,
        margin:               2,
        color:                { dark: '#000000', light: '#ffffff' },
        errorCorrectionLevel: 'H',
      });

      // Also save as PNG file to disk
      await QRCode.toFile(pngPath, qrUrl, {
        width:                400,
        margin:               2,
        color:                { dark: '#000000', light: '#ffffff' },
        errorCorrectionLevel: 'H',
      });

      // Create Cup document
      await Cup.create({
        cupId,
        qrCodeUrl: dataUrl,
        status:    'Available',
      });

      console.log(`✅ Generated ${cupId} → scripts/output/${cupId}.png`);
      created++;
    }

    // 3. Summary
    console.log(`\n🎉 Done! Created ${created} cups, skipped ${skipped}. PNG files saved to scripts/output/`);

    // 4. Clean disconnect
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('\n❌ Error during QR generation:', err.message);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
};

main();
