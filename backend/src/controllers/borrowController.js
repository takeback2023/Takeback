const Cup               = require('../models/Cup');
const BorrowRecord      = require('../models/BorrowRecord');
const WalletTransaction = require('../models/WalletTransaction');
const User              = require('../models/User');
const { successResponse, errorResponse } = require('../utils/apiResponse');

// ─────────────────────────────────────────────────────────────────────────────

/**
 * @route   POST /api/borrow
 * @access  Private (user)
 * @desc    Borrow an available cup — deduct ₹150 deposit from wallet
 */
const borrowCup = async (req, res) => {
  try {
    const cupId = req.body.cupId?.trim().toUpperCase();

    if (!cupId) {
      return errorResponse(res, 'Cup ID is required', 400);
    }

    // ── 1. Verify cup exists ───────────────────────────────────────────────────
    const cup = await Cup.findOne({ cupId });
    if (!cup) {
      return errorResponse(res, 'Cup not found in registry', 404);
    }

    // ── 2. Verify cup is available ────────────────────────────────────────────
    if (cup.status !== 'Available') {
      return errorResponse(
        res,
        `This cup is currently ${cup.status} and cannot be borrowed`,
        400
      );
    }

    // ── 3. Fetch the borrowing user with a fresh read (latest walletBalance) ──
    const user = await User.findById(req.user._id);

    // ── 4. Wallet balance check ───────────────────────────────────────────────
    if (user.walletBalance < 150) {
      return errorResponse(
        res,
        `Insufficient wallet balance. You have ₹${user.walletBalance}. Minimum ₹150 required to borrow.`,
        400
      );
    }

    // ── 5. Atomic-style operations (all succeed or error is surfaced) ─────────

    // a) Deduct ₹150 deposit
    user.walletBalance -= 150;
    await user.save();

    // b) Create borrow record
    const borrowRecord = await BorrowRecord.create({
      userId:   user._id,
      userName: user.name,
      cupId,
      status:   'Borrowed',
    });

    // c) Mark cup as borrowed
    cup.status = 'Borrowed';
    await cup.save();

    // d) Log wallet debit
    await WalletTransaction.create({
      userId:  user._id,
      type:    'debit',
      amount:  150,
      remarks: `Borrow deposit for cup ${cupId}`,
    });

    // ─────────────────────────────────────────────────────────────────────────
    return successResponse(res, {
      message:       'Cup borrowed successfully! ₹150 deposit deducted from your wallet.',
      walletBalance: user.walletBalance,
      borrowRecord,
    });
  } catch (err) {
    console.error('borrowCup error:', err);
    return errorResponse(res, err.message || 'Failed to borrow cup', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────

/**
 * @route   POST /api/return-request
 * @access  Private (user)
 * @desc    Submit a return request for a cup the user has borrowed.
 *          Admin will verify the physical return and issue the ₹50 refund.
 */
const requestReturn = async (req, res) => {
  try {
    const cupId = req.body.cupId?.trim().toUpperCase();

    if (!cupId) {
      return errorResponse(res, 'Cup ID is required', 400);
    }

    // ── 1. Find the user's active borrow record for this cup ──────────────────
    const borrowRecord = await BorrowRecord.findOne({
      userId: req.user._id,
      cupId,
      status: 'Borrowed',
    });

    if (!borrowRecord) {
      return errorResponse(
        res,
        'No active borrow record found for this cup under your account',
        400
      );
    }

    // ── 2. Find the cup ───────────────────────────────────────────────────────
    const cup = await Cup.findOne({ cupId });

    // ── 3. Update both record and cup to 'Return Requested' ───────────────────
    borrowRecord.status = 'Return Requested';
    await borrowRecord.save();

    if (cup) {
      cup.status = 'Return Requested';
      await cup.save();
    }

    // ─────────────────────────────────────────────────────────────────────────
    return successResponse(res, {
      message:
        'Return request submitted! Please hand the cup to the café counter for admin verification to receive your ₹50 refund.',
    });
  } catch (err) {
    console.error('requestReturn error:', err);
    return errorResponse(res, err.message || 'Failed to submit return request', 500);
  }
};

module.exports = { borrowCup, requestReturn };
