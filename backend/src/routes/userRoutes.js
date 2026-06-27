const express = require('express');
const router  = express.Router();

const { getUserDashboard } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

// GET /api/user/dashboard  — returns wallet balance + borrow history
router.get('/dashboard', protect, getUserDashboard);

module.exports = router;
