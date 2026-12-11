const express = require('express');
const router = express.Router();
const { register, login, me, logout, refresh, profile, updateProfile } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const validate = require('../middleware/validate');
const { registerSchema, loginSchema, updateProfileSchema } = require('../schemas/authSchema');

router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);

router.use(authenticate);

router.post('/logout', logout);
router.post('/refresh', refresh);
router.get('/me', me);

router.get('/profile', profile);
router.put('/profile', validate(updateProfileSchema), updateProfile);

module.exports = router;