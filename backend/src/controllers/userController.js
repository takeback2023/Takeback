const User              = require('../models/User');
const BorrowRecord      = require('../models/BorrowRecord');
const WalletTransaction = require('../models/WalletTransaction');
const { successResponse, errorResponse } = require('../utils/apiResponse');

/**
 * @route   GET /api/user/dashboard
 * @access  Private (user)
 * @desc    Return the current user's latest wallet balance, borrow history,
 *          and full wallet transaction ledger
 */
const getUserDashboard = async (req, res) => {
  try {
    // Fresh read to always return the latest walletBalance
    const user = await User.findById(req.user._id).select('walletBalance name email');

    const [borrowHistory, walletTransactions] = await Promise.all([
      BorrowRecord.find({ userId: req.user._id })
        .sort({ borrowedAt: -1 })
        .select('_id cupId status borrowedAt returnedAt adminRemarks'),

      WalletTransaction.find({ userId: req.user._id })
        .sort({ timestamp: -1 })
        .select('type amount remarks timestamp'),
    ]);

    return successResponse(res, {
      walletBalance: user.walletBalance,
      borrowHistory,
      walletTransactions,
    });
  } catch (err) {
    console.error('getUserDashboard error:', err);
    return errorResponse(res, err.message || 'Failed to fetch dashboard data', 500);
  }
};

module.exports = { getUserDashboard };
