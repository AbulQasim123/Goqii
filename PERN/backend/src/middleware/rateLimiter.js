const rateLimit = require('express-rate-limit');
const { rateLimit: limits } = require('../config/env');

const apiLimiter = rateLimit({
    windowMs: limits.windowMs,
    max: limits.max,
    message: { message: 'Too many requests from this IP, please try again later.' },
});

const authMinutes = Math.ceil(limits.auth.windowMs / 60000);

const authLimiter = rateLimit({
    windowMs: limits.auth.windowMs,
    max: limits.auth.max,
    message: {
        message: `Too many authentication attempts, please try again after ${authMinutes} minute${authMinutes > 1 ? 's' : ''}.`,
    },
    skipSuccessfulRequests: true,
});

module.exports = { apiLimiter, authLimiter };