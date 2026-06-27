const Cup          = require('../models/Cup');
const BorrowRecord = require('../models/BorrowRecord');
const { generateQRCodeDataURL } = require('../services/qrService');
const { successResponse, errorResponse } = require('../utils/apiResponse');

// ─── Controller functions ─────────────────────────────────────────────────────

/**
 * @route   GET /api/cups
 * @access  Public
 * @desc    Return all cups sorted newest first
 */
const getAllCups = async (req, res) => {
  try {
    const cups = await Cup.find().sort({ createdAt: -1 });
    return successResponse(res, { cups });
  } catch (err) {
    console.error('getAllCups error:', err);
    return errorResponse(res, err.message || 'Failed to fetch cups', 500);
  }
};

/**
 * @route   GET /api/cups/:cupId
 * @access  Public
 * @desc    Return a single cup and its most recent active borrow record
 */
const getCupById = async (req, res) => {
  try {
    const cupId = req.params.cupId.toUpperCase();

    const cup = await Cup.findOne({ cupId });
    if (!cup) {
      return errorResponse(res, 'Cup not found in registry', 404);
    }

    // Most recent borrow record that is still active (Borrowed OR Return Requested)
    const lastRecord = await BorrowRecord.findOne({
      cupId,
      status: { $in: ['Borrowed', 'Return Requested'] },
    }).sort({ borrowedAt: -1 });

    return successResponse(res, { cup, lastRecord: lastRecord || null });
  } catch (err) {
    console.error('getCupById error:', err);
    return errorResponse(res, err.message || 'Failed to fetch cup', 500);
  }
};

/**
 * @route   POST /api/cups
 * @access  Private — Admin only
 * @desc    Register a new cup and generate its QR code
 */
const addCup = async (req, res) => {
  try {
    const cupId = req.body.cupId?.trim().toUpperCase();

    if (!cupId) {
      return errorResponse(res, 'Cup ID is required', 400);
    }

    const existing = await Cup.findOne({ cupId });
    if (existing) {
      return errorResponse(res, 'Cup ID already registered', 400);
    }

    // Generate embedded QR code data URL
    const qrCodeUrl = await generateQRCodeDataURL(cupId);

    const cup = await Cup.create({ cupId, qrCodeUrl });

    return successResponse(res, { cup }, 'Cup added to registry', 201);
  } catch (err) {
    console.error('addCup error:', err);
    return errorResponse(res, err.message || 'Failed to add cup', 500);
  }
};

/**
 * @route   DELETE /api/cups/:cupId
 * @access  Private — Admin only
 * @desc    Remove a cup from the registry (only if it is not currently in circulation)
 */
const deleteCup = async (req, res) => {
  try {
    const cupId = req.params.cupId.toUpperCase();

    const cup = await Cup.findOne({ cupId });
    if (!cup) {
      return errorResponse(res, 'Cup not found in registry', 404);
    }

    // Block deletion if cup is currently borrowed or has a pending return
    const activeRecord = await BorrowRecord.findOne({
      cupId,
      status: { $in: ['Borrowed', 'Return Requested'] },
    });
    if (activeRecord) {
      return errorResponse(res, 'Cannot remove cup currently in circulation', 400);
    }

    await Cup.deleteOne({ cupId });

    return successResponse(res, { message: 'Cup removed from registry' });
  } catch (err) {
    console.error('deleteCup error:', err);
    return errorResponse(res, err.message || 'Failed to delete cup', 500);
  }
};

module.exports = { getAllCups, getCupById, addCup, deleteCup };
