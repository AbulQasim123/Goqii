const express = require('express');
const router = express.Router();
const { forgot, reset } = require('../controllers/passwordResetController');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/forgot-password', authLimiter, forgot);
router.post('/reset-password', authLimiter, reset);

module.exports = router;