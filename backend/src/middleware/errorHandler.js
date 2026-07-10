const ApiError = require('../utils/ApiError');

// Centralized error handler. All controllers throw / forward errors here
// via asyncHandler, ensuring consistent JSON error responses and status
// codes across the whole API.
const errorHandler = (err, req, res, next) => {
  let statusCode = err instanceof ApiError ? err.statusCode : 500;
  let message = err.message || 'Internal server error';

  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  }

  // Mongoose duplicate key errors (e.g. duplicate email, or duplicate
  // table+date+timeSlot reservation caught by the unique index)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {}).join(', ');
    if (err.keyPattern && err.keyPattern.table) {
      message = 'This table is already booked for the selected date and time slot';
    } else {
      message = `Duplicate value for field: ${field}`;
    }
  }

  // Malformed ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}: ${err.value}`;
  }

  if (process.env.NODE_ENV !== 'production') {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};

const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}`,
  });
};

module.exports = { errorHandler, notFound };
