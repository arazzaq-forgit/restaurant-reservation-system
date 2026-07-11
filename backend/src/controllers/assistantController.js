const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { isConfigured, parseReservationRequest } = require('../utils/aiClient');

// @desc    Report whether the AI assistant is configured (has an API key)
// @route   GET /api/assistant/status
// @access  Private
const getStatus = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, data: { configured: isConfigured() } });
});

// @desc    Parse a free-text booking request into { date, timeSlot, guests }
// @route   POST /api/assistant/parse
// @access  Private/Customer
const parseRequest = asyncHandler(async (req, res) => {
  if (!isConfigured()) {
    throw new ApiError(503, 'The AI assistant is not configured on this server. Use the form below instead.');
  }

  const { message } = req.body;

  try {
    const result = await parseReservationRequest(message);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    // Surface a friendly, specific failure rather than a generic 500 so the
    // frontend can show a clear fallback message and the form stays usable.
    throw new ApiError(502, `The AI assistant couldn't process that request: ${err.message}`);
  }
});

module.exports = { getStatus, parseRequest };
