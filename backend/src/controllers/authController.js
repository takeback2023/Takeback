const jwt  = require('jsonwebtoken');
const User = require('../models/User');
const { successResponse, errorResponse } = require('../utils/apiResponse');

// ─── Helper ───────────────────────────────────────────────────────────────────
/**
 * Generate a signed JWT for the given userId and role.
 * @param {string} userId
 * @param {string} role
 * @returns {string} signed JWT
 */
const generateToken = (userId, role) => {
  return jwt.sign(
    { id: userId, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );
};

// ─── Controllers ──────────────────────────────────────────────────────────────

/**
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res) => {
  try {
    const { name, email, password, phone, role } = req.body;

    // ── Validate required fields ───────────────────────────────────────────────
    if (!name || !email || !password || !phone) {
      return errorResponse(res, 'Name, email, password and phone are required', 400);
    }

    // ── Check for duplicate email ──────────────────────────────────────────────
    const existing = await User.findOne({ email });
    if (existing) {
      return errorResponse(res, 'Email already registered', 400);
    }

    // ── Create user (pre-save hook will hash passwordHash) ────────────────────
    const user = await User.create({
      name,
      email,
      phone,
      passwordHash: password,        // model's pre-save hook hashes this
      role: role || 'user',
    });

    const token = generateToken(user._id, user.role);

    return successResponse(
      res,
      {
        token,
        user: {
          id:            user._id,
          name:          user.name,
          email:         user.email,
          role:          user.role,
          walletBalance: user.walletBalance,
        },
      },
      'Registration successful',
      201
    );
  } catch (err) {
    console.error('register error:', err);
    return errorResponse(res, err.message || 'Registration failed', 500);
  }
};

/**
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // ── Validate ───────────────────────────────────────────────────────────────
    if (!email || !password) {
      return errorResponse(res, 'Email and password are required', 400);
    }

    // ── Look up user (passwordHash is selected by default since it is not
    //    excluded in the schema — the select('-passwordHash') is only in protect) ─
    const user = await User.findOne({ email });
    if (!user) {
      return errorResponse(res, 'Invalid email or password', 401);
    }

    // ── Verify password ────────────────────────────────────────────────────────
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return errorResponse(res, 'Invalid email or password', 401);
    }

    const token = generateToken(user._id, user.role);

    return successResponse(res, {
      token,
      user: {
        id:            user._id,
        name:          user.name,
        email:         user.email,
        role:          user.role,
        walletBalance: user.walletBalance,
      },
    });
  } catch (err) {
    console.error('login error:', err);
    return errorResponse(res, err.message || 'Login failed', 500);
  }
};

/**
 * @route   GET /api/auth/me
 * @access  Private (protect middleware pre-populates req.user)
 */
const getMe = async (req, res) => {
  try {
    return successResponse(res, {
      user: {
        id:            req.user._id,
        name:          req.user.name,
        email:         req.user.email,
        role:          req.user.role,
        walletBalance: req.user.walletBalance,
      },
    });
  } catch (err) {
    console.error('getMe error:', err);
    return errorResponse(res, err.message || 'Could not fetch user', 500);
  }
};

module.exports = { register, login, getMe };
