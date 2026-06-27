const express = require('express');
const router  = express.Router();

const {
  getAnalytics,
  getPendingReturns,
  getBorrowLogs,
  verifyReturn,
  rejectReturn,
  adjustCashback,
  getUsers,
  getPartnerApplications,
  updatePartnerStatus,
} = require('../controllers/adminController');

const { protect }   = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');

// All admin routes require a valid JWT AND admin role

// GET  /api/admin/analytics
router.get('/analytics',       protect, adminOnly, getAnalytics);

// GET  /api/admin/pending-returns
router.get('/pending-returns', protect, adminOnly, getPendingReturns);

// GET  /api/admin/borrow-records
router.get('/borrow-records',  protect, adminOnly, getBorrowLogs);

// POST /api/admin/verify-return
router.post('/verify-return',  protect, adminOnly, verifyReturn);

// POST /api/admin/reject-return
router.post('/reject-return',  protect, adminOnly, rejectReturn);

// POST /api/admin/adjust-cashback
router.post('/adjust-cashback', protect, adminOnly, adjustCashback);

// GET  /api/admin/users  — list all registered users
router.get('/users', protect, adminOnly, getUsers);

// GET  /api/admin/partner-applications  — list all café partnership forms
router.get('/partner-applications', protect, adminOnly, getPartnerApplications);

// PATCH /api/admin/partner-applications/:id  — update application status
router.patch('/partner-applications/:id', protect, adminOnly, updatePartnerStatus);

module.exports = router;
