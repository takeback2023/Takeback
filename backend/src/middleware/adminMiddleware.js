const { errorResponse } = require('../utils/apiResponse');

/**
 * @desc  Restrict a route to admin-role users only.
 *        Must be used AFTER the protect middleware so req.user is already set.
 */
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  return errorResponse(res, 'Access denied. Admin privileges required.', 403);
};

module.exports = { adminOnly };
