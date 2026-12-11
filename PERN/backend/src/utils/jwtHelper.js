const jwt = require("jsonwebtoken");
const { jwt: jwtConfig } = require("../config/env");

const JWT_SECRET = jwtConfig.secret;
const JWT_EXPIRES_IN = jwtConfig.expiresIn;

const generateToken = (userId, expiresIn = JWT_EXPIRES_IN) => {
    return jwt.sign({ userId }, JWT_SECRET, { expiresIn });
};

const verifyToken = (token) => {
    return jwt.verify(token, JWT_SECRET);
};

const extractBearerToken = (authHeader) => {
    if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
    return authHeader.split(" ")[1];
};

module.exports = { generateToken, verifyToken, extractBearerToken };