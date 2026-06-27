/**
 * @desc  Send a standardised success response
 * @param {import('express').Response} res
 * @param {Object}  data       - Extra fields spread into the response body
 * @param {string}  message    - Human-readable success message
 * @param {number}  statusCode - HTTP status code (default 200)
 */
const successResponse = (res, data = {}, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    ...data,
  });
};

/**
 * @desc  Send a standardised error response
 * @param {import('express').Response} res
 * @param {string}  message    - Human-readable error message
 * @param {number}  statusCode - HTTP status code (default 400)
 */
const errorResponse = (res, message = 'An error occurred', statusCode = 400) => {
  return res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = { successResponse, errorResponse };
