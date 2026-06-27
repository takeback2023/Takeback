const express = require('express');
const router  = express.Router();

const { borrowCup, requestReturn } = require('../controllers/borrowController');
const { protect } = require('../middleware/authMiddleware');

// POST /api/borrow          → borrow a cup (deducts ₹150 deposit)
router.post('/borrow', protect, borrowCup);

// POST /api/return-request  → request a return (admin verifies & refunds)
router.post('/return-request', protect, requestReturn);

module.exports = router;
