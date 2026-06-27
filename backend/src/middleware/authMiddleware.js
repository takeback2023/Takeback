const jwt  = require('jsonwebtoken');
const User = require('../models/User');
const { errorResponse } = require('../utils/apiResponse');

/**
 * @desc  Protect routes — verifies Bearer JWT and attaches req.user
 */
const protect = async (req, res, next) => {
  try {
    // ── 1. Extract token ───────────────────────────────────────────────────────
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 'Not authorized. No token.', 401);
    }

    const token = authHeader.split(' ')[1];

    // ── 2. Verify ──────────────────────────────────────────────────────────────
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // ── 3. Fetch user (exclude passwordHash) ───────────────────────────────────
    const user = await User.findById(decoded.id).select('-passwordHash');
    if (!user) {
      return errorResponse(res, 'User no longer exists', 401);
    }

    // ── 4. Attach to request and continue ──────────────────────────────────────
    req.user = user;
    next();
  } catch (err) {
    return errorResponse(res, 'Token verification failed', 401);
  }
};

module.exports = { protect };
