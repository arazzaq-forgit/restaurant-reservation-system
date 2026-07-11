const express = require('express');
const { getStatus, parseRequest } = require('../controllers/assistantController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const schemas = require('../validation/schemas');

const router = express.Router();

router.get('/status', protect, getStatus);
router.post('/parse', protect, authorize('customer'), validate({ body: schemas.assistantMessage }), parseRequest);

module.exports = router;
