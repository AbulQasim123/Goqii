const passwordResetService = require('../services/passwordResetService');
const asyncHandler = require('../utils/asyncHandler');

const forgot = asyncHandler(async (req, res) => {
    await passwordResetService.requestReset(req.body.email);
    res.json({ message: 'Password reset link sent to your email' });
});

const reset = asyncHandler(async (req, res) => {
    await passwordResetService.resetPassword(req.body);
    res.json({ message: 'Password reset successfully' });
});

module.exports = { forgot, reset };