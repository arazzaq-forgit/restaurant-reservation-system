const express = require('express');
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const schemas = require('../validation/schemas');

const router = express.Router();

router.post('/register', validate({ body: schemas.register }), register);
router.post('/login', validate({ body: schemas.login }), login);
router.get('/me', protect, getMe);

module.exports = router;
