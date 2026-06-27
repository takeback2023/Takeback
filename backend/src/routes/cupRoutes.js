const express = require('express');
const router  = express.Router();

const { getAllCups, getCupById, addCup, deleteCup } = require('../controllers/cupController');
const { protect }   = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');

// GET  /api/cups          → list all cups (public)
router.get('/', getAllCups);

// GET  /api/cups/:cupId   → single cup + last active borrow record (public)
router.get('/:cupId', getCupById);

// POST /api/cups          → add cup + auto-generate QR (admin only)
router.post('/', protect, adminOnly, addCup);

// DELETE /api/cups/:cupId → remove cup from registry (admin only)
router.delete('/:cupId', protect, adminOnly, deleteCup);

module.exports = router;
