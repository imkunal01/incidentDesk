const jwt = require("jsonwebtoken");
const AppError = require("./AppError");

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length === 0) {
    throw new AppError(500, "CONFIG_ERROR", "JWT_SECRET is not configured.");
  }
  return secret;
}

function signToken(user) {
  return jwt.sign(
    { sub: String(user._id || user.id), role: user.role },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" },
  );
}

function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

module.exports = { getJwtSecret, signToken, verifyToken };
