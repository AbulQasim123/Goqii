const express = require('express');
const router = express.Router();
const { forgot, reset } = require('../controllers/passwordResetController');
const { authLimiter } = require('../middleware/rateLimiter');
const validate = require('../middleware/validate');
const { forgotPasswordSchema, resetPasswordSchema } = require('../schemas/authSchema');

router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), forgot);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), reset);

module.exports = router;