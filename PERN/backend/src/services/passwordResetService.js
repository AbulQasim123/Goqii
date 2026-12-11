const crypto = require('crypto');
const path = require('path');
const ejs = require('ejs');

const userRepository = require('../repositories/userRepository');
const passwordResetRepository = require('../repositories/passwordResetRepository');
const { sendEmail } = require('../config/mail');
const ApiError = require('../utils/ApiError');
const { frontendUrl } = require('../config/env');

const TOKEN_EXPIRY_MINUTES = 60;
const normalizeEmail = (email) => email.trim().toLowerCase();
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const requestReset = async (email) => {
    const normalizedEmail = normalizeEmail(email);

    const user = await userRepository.findByEmail(normalizedEmail);
    if (!user) throw ApiError.notFound('No account found with this email address');

    // Raw token user ko email mein jaata hai, DB mein sirf uska hash
    const rawToken = crypto.randomBytes(64).toString('hex');

    await passwordResetRepository.deleteByEmail(normalizedEmail); // purana token hatao
    await passwordResetRepository.create({ email: normalizedEmail, token: hashToken(rawToken) });

    const resetUrl =
        `${frontendUrl}/reset-password` +
        `?token=${rawToken}` +
        `&email=${encodeURIComponent(normalizedEmail)}`;

    try {
        const html = await ejs.renderFile(
            path.join(__dirname, '../views/emails/password-reset.ejs'),
            { name: user.name, resetUrl }
        );

        const mailResult = await sendEmail({
            to: user.email,
            subject: 'Password Reset Request - GOQii Task Manager',
            text: `Click here to reset your password: ${resetUrl}`,
            html,
        });

        console.log('Password reset email sent:', mailResult.messageId);
    } catch (err) {
        console.error('Password reset email failed:', err);

        // Email nahi gayi to token bekaar hai
        await passwordResetRepository.deleteByEmail(normalizedEmail);
        throw ApiError.badRequest('Unable to send password reset email');
    }
};

const resetPassword = async ({ email, token, password }) => {
    const normalizedEmail = normalizeEmail(email);

    const record = await passwordResetRepository.findByEmail(normalizedEmail);
    if (!record || record.token !== hashToken(token)) {
        throw ApiError.badRequest('Invalid or expired reset token');
    }

    const ageMinutes = (Date.now() - new Date(record.created_at).getTime()) / (1000 * 60);
    if (ageMinutes > TOKEN_EXPIRY_MINUTES) {
        await passwordResetRepository.deleteByEmail(normalizedEmail);
        throw ApiError.badRequest('Reset token expired');
    }

    const user = await userRepository.findByEmail(normalizedEmail);
    if (!user) throw ApiError.notFound('User not found');

    user.password = password; // beforeSave hook hash karta hai
    await userRepository.save(user);

    await passwordResetRepository.deleteByEmail(normalizedEmail); // token ek hi baar use hoga
};

module.exports = { requestReset, resetPassword };