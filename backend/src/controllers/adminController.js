const Cup                = require('../models/Cup');
const BorrowRecord       = require('../models/BorrowRecord');
const WalletTransaction  = require('../models/WalletTransaction');
const User               = require('../models/User');
const PartnerApplication = require('../models/PartnerApplication');
const { successResponse, errorResponse } = require('../utils/apiResponse');

// ─────────────────────────────────────────────────────────────────────────────

/**
 * @route   GET /api/admin/analytics
 * @access  Private — Admin only
 * @desc    Platform-wide stats for the admin dashboard
 */
const getAnalytics = async (req, res) => {
  try {
    const [
      totalCups,
      activeRentals,
      returnRequestsCount,
      registeredUsers,
      payoutAgg,
      partnerApplicationsCount,
    ] = await Promise.all([
      Cup.countDocuments(),
      Cup.countDocuments({ status: 'Borrowed' }),
      Cup.countDocuments({ status: 'Return Requested' }),
      User.countDocuments({ role: 'user' }),
      WalletTransaction.aggregate([
        {
          $match: {
            type:    'credit',
            remarks: { $regex: 'Return refund', $options: 'i' },
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      PartnerApplication.countDocuments({ status: 'pending' }),
    ]);

    const totalPayoutAmount = payoutAgg[0]?.total || 0;

    return successResponse(res, {
      stats: {
        totalCups,
        activeRentals,
        returnRequestsCount,
        registeredUsers,
        totalPayoutAmount,
        partnerApplicationsCount,
      },
    });
  } catch (err) {
    console.error('getAnalytics error:', err);
    return errorResponse(res, err.message || 'Failed to fetch analytics', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────

/**
 * @route   GET /api/admin/pending-returns
 * @access  Private — Admin only
 * @desc    List all borrow records awaiting admin verification (oldest first)
 */
const getPendingReturns = async (req, res) => {
  try {
    const pendingRequests = await BorrowRecord.find({ status: 'Return Requested' })
      .sort({ borrowedAt: 1 }); // ascending — oldest request first

    return successResponse(res, { pendingRequests });
  } catch (err) {
    console.error('getPendingReturns error:', err);
    return errorResponse(res, err.message || 'Failed to fetch pending returns', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────

/**
 * @route   GET /api/admin/borrow-records
 * @access  Private — Admin only
 * @desc    Full borrow history log, newest first
 */
const getBorrowLogs = async (req, res) => {
  try {
    const logs = await BorrowRecord.find().sort({ borrowedAt: -1 });
    return successResponse(res, { logs });
  } catch (err) {
    console.error('getBorrowLogs error:', err);
    return errorResponse(res, err.message || 'Failed to fetch borrow logs', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────

/**
 * @route   POST /api/admin/verify-return
 * @access  Private — Admin only
 * @desc    Confirm a physical cup return → restore cup, refund ₹50 to user wallet
 */
const verifyReturn = async (req, res) => {
  try {
    const { recordId, remarks } = req.body;

    // ── 1. Locate the borrow record ────────────────────────────────────────────
    const borrowRecord = await BorrowRecord.findById(recordId);
    if (!borrowRecord) {
      return errorResponse(res, 'Borrow record not found', 404);
    }

    if (borrowRecord.status !== 'Return Requested') {
      return errorResponse(res, 'This record is not pending return', 400);
    }

    // ── 2. Fetch related cup and user ─────────────────────────────────────────
    const cup  = await Cup.findOne({ cupId: borrowRecord.cupId });
    const user = await User.findById(borrowRecord.userId);

    // ── 3. a) Close the borrow record ─────────────────────────────────────────
    borrowRecord.status       = 'Returned';
    borrowRecord.returnedAt   = new Date();
    borrowRecord.adminRemarks = remarks || 'Return verified by admin';
    await borrowRecord.save();

    // ── 3. b) Mark cup available again ────────────────────────────────────────
    if (cup) {
      cup.status = 'Available';
      await cup.save();
    }

    // ── 3. c) Credit ₹50 refund to user wallet ────────────────────────────────
    user.walletBalance += 50;
    await user.save();

    // ── 3. d) Log the wallet credit ───────────────────────────────────────────
    await WalletTransaction.create({
      userId:  user._id,
      type:    'credit',
      amount:  50,
      remarks: `Return refund for cup ${borrowRecord.cupId}`,
    });

    return successResponse(res, {
      message: 'Return verified. ₹50 refunded to user wallet.',
    });
  } catch (err) {
    console.error('verifyReturn error:', err);
    return errorResponse(res, err.message || 'Failed to verify return', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────

/**
 * @route   POST /api/admin/reject-return
 * @access  Private — Admin only
 * @desc    Reject a return request — cup stays borrowed, no refund issued
 */
const rejectReturn = async (req, res) => {
  try {
    const { recordId, remarks } = req.body;

    // ── 1. Locate the borrow record ────────────────────────────────────────────
    const borrowRecord = await BorrowRecord.findById(recordId);
    if (!borrowRecord) {
      return errorResponse(res, 'Borrow record not found', 404);
    }

    if (borrowRecord.status !== 'Return Requested') {
      return errorResponse(res, 'This record is not pending return', 400);
    }

    // ── 2. Find the cup ───────────────────────────────────────────────────────
    const cup = await Cup.findOne({ cupId: borrowRecord.cupId });

    // ── 3. Revert both statuses to 'Borrowed' ─────────────────────────────────
    borrowRecord.status       = 'Borrowed';
    borrowRecord.adminRemarks = remarks || '';
    await borrowRecord.save();

    if (cup) {
      cup.status = 'Borrowed';
      await cup.save();
    }

    return successResponse(res, {
      message: 'Return rejected. Cup lease restored to active borrow.',
    });
  } catch (err) {
    console.error('rejectReturn error:', err);
    return errorResponse(res, err.message || 'Failed to reject return', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────

/**
 * @route   POST /api/admin/adjust-cashback
 * @access  Private — Admin only
 * @desc    Manually credit or debit a user's wallet balance
 */
const adjustCashback = async (req, res) => {
  try {
    const { email, amount, remarks } = req.body;

    if (!email || amount === undefined || amount === null || amount === '') {
      return errorResponse(res, 'Email and amount are required', 400);
    }

    const user = await User.findOne({ email });
    if (!user) {
      return errorResponse(res, 'User not found with that email', 404);
    }

    const adjustmentAmount = parseFloat(amount);

    user.walletBalance += adjustmentAmount;
    await user.save();

    await WalletTransaction.create({
      userId:  user._id,
      type:    adjustmentAmount >= 0 ? 'credit' : 'debit',
      amount:  Math.abs(adjustmentAmount),
      remarks: remarks || 'Manual admin adjustment',
    });

    return successResponse(res, {
      message:    `Wallet balance adjusted by ₹${adjustmentAmount}`,
      newBalance: user.walletBalance,
    });
  } catch (err) {
    console.error('adjustCashback error:', err);
    return errorResponse(res, err.message || 'Failed to adjust wallet balance', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────

/**
 * @route   GET /api/admin/users
 * @access  Private — Admin only
 * @desc    List all registered users (excludes passwordHash)
 */
const getUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select('-passwordHash')
      .sort({ createdAt: -1 });

    return successResponse(res, { users });
  } catch (err) {
    console.error('getUsers error:', err);
    return errorResponse(res, err.message || 'Failed to fetch users', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────

/**
 * @route   GET /api/admin/partner-applications
 * @access  Private — Admin only
 * @desc    List all partner/café applications, newest first
 */
const getPartnerApplications = async (req, res) => {
  try {
    const applications = await PartnerApplication.find().sort({ submittedAt: -1 });
    return successResponse(res, { applications });
  } catch (err) {
    console.error('getPartnerApplications error:', err);
    return errorResponse(res, err.message || 'Failed to fetch partner applications', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────

/**
 * @route   PATCH /api/admin/partner-applications/:id
 * @access  Private — Admin only
 * @desc    Update status of a partner application (pending → contacted → onboarded)
 */
const updatePartnerStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'contacted', 'onboarded'];
    if (!validStatuses.includes(status)) {
      return errorResponse(res, `Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400);
    }

    const application = await PartnerApplication.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    if (!application) {
      return errorResponse(res, 'Partner application not found', 404);
    }

    return successResponse(res, {
      message: `Application status updated to "${status}"`,
      application,
    });
  } catch (err) {
    console.error('updatePartnerStatus error:', err);
    return errorResponse(res, err.message || 'Failed to update partner status', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────

module.exports = {
  getAnalytics,
  getPendingReturns,
  getBorrowLogs,
  verifyReturn,
  rejectReturn,
  adjustCashback,
  getUsers,
  getPartnerApplications,
  updatePartnerStatus,
};
