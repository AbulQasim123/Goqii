const authService = require('../services/authService');
const { authResponse } = require('../utils/responseHelper');
const asyncHandler = require('../utils/asyncHandler');

const register = asyncHandler(async (req, res) => {
    const { token, user } = await authService.register(req.body, req.ip);
    return authResponse(res, token, user);
});

const login = asyncHandler(async (req, res) => {
    const { token, user } = await authService.login(req.body, req.ip);
    return authResponse(res, token, user);
});

const me = asyncHandler(async (req, res) => {
    res.json(req.user);
});

const logout = asyncHandler(async (req, res) => {
    await authService.logout(req.user, req.ip);
    res.json({ message: 'Successfully logged out' });
});

const refresh = asyncHandler(async (req, res) => {
    const { token, user } = authService.refresh(req.user);
    return authResponse(res, token, user);
});

const profile = asyncHandler(async (req, res) => {
    const user = await authService.getProfile(req.user.id);
    res.json({ status: true, data: user });
});

const updateProfile = asyncHandler(async (req, res) => {
    const user = await authService.updateProfile(req.user.id, req.body, req.ip);
    res.json({
        status: true,
        message: 'Profile updated successfully',
        data: user,
    });
});

module.exports = { register, login, me, logout, refresh, profile, updateProfile };