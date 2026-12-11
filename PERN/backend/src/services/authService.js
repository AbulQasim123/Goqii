const userRepository = require('../repositories/userRepository');
const { logAudit } = require('../utils/auditLogger');
const { generateToken } = require('../utils/jwtHelper');
const ApiError = require('../utils/ApiError');

const normalizeEmail = (email) => email.trim().toLowerCase();
const actorLabel = (user) => (user.isAdmin() ? 'Admin' : 'User');

const invalidCredentials = () =>
    ApiError.validation('Invalid credentials', { email: ['Invalid credentials.'] });

const register = async ({ name, email, password, role }, ip) => {
    let user;
    try {
        user = await userRepository.create({
            name: name.trim(),
            email: normalizeEmail(email),
            password, // beforeSave hook hash karta hai
            role: role === 'admin' ? 'admin' : 'user',
        });
    } catch (err) {
        if (err.name === 'SequelizeUniqueConstraintError') {
            throw ApiError.conflict('Email already registered');
        }
        throw err;
    }

    await logAudit({
        userId: user.id,
        action: 'login',
        entityType: 'User',
        entityId: user.id,
        description: `${actorLabel(user)} registered and logged in`,
        ipAddress: ip,
    });

    return { token: generateToken(user.id), user };
};

const login = async ({ email, password }, ip) => {
    const user = await userRepository.findByEmail(normalizeEmail(email));

    // Email ya password galat: same error, taaki pata na chale kaunsa galat tha
    if (!user || !(await user.comparePassword(password))) {
        throw invalidCredentials();
    }

    await logAudit({
        userId: user.id,
        action: 'login',
        entityType: 'User',
        entityId: user.id,
        description: `${actorLabel(user)} logged in`,
        ipAddress: ip,
    });

    return { token: generateToken(user.id), user };
};

const logout = async (user, ip) => {
    await logAudit({
        userId: user.id,
        action: 'logout',
        entityType: 'User',
        entityId: user.id,
        description: `${actorLabel(user)} logged out`,
        ipAddress: ip,
    });
};

const refresh = (user) => ({ token: generateToken(user.id), user });

const getProfile = async (userId) => {
    const user = await userRepository.findById(userId, [
        'id', 'name', 'email', 'role', 'createdAt', 'updatedAt',
    ]);
    if (!user) throw ApiError.notFound('User not found');
    return user;
};

const updateProfile = async (userId, { name, email, password }, ip) => {
    const user = await userRepository.findById(userId);
    if (!user) throw ApiError.notFound('User not found');

    const newEmail = normalizeEmail(email);

    // Email kisi aur user ka to nahi
    if (newEmail !== user.email) {
        const existing = await userRepository.findByEmail(newEmail);
        if (existing) throw ApiError.conflict('Email already registered');
    }

    user.name = name.trim();
    user.email = newEmail;
    if (password) user.password = password; // sirf tab jab user ne diya ho

    await userRepository.save(user);

    await logAudit({
        userId: user.id,
        action: 'profile_update',
        entityType: 'User',
        entityId: user.id,
        description: password ? 'Profile and password updated' : 'Profile updated',
        ipAddress: ip,
    });

    return user;
};

module.exports = { register, login, logout, refresh, getProfile, updateProfile };