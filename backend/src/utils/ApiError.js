// Simple custom error class carrying an HTTP status code, used across
// controllers so the central error handler can respond consistently.
class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = ApiError;
