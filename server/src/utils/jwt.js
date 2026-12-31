const jwt = require("jsonwebtoken");

const DURATION_UNITS = { s: 1, m: 60, h: 3600, d: 86400 };
const MAX_TOKEN_LIFETIME_SECONDS = DURATION_UNITS.d;

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("JWT_SECRET must contain at least 32 bytes.");
  }
  return secret;
}

function getExpiresIn() {
  const expiresIn = process.env.JWT_EXPIRES_IN;
  const match = expiresIn?.match(/^([1-9]\d*)(s|m|h|d)$/);
  const lifetimeSeconds = match
    ? Number(match[1]) * DURATION_UNITS[match[2]]
    : 0;

  if (!match || lifetimeSeconds > MAX_TOKEN_LIFETIME_SECONDS) {
    throw new Error("JWT_EXPIRES_IN must be a duration from 1 second to 24 hours.");
  }
  return expiresIn;
}

function signToken(userId) {
  return jwt.sign({ sub: userId }, getSecret(), {
    algorithm: "HS256",
    expiresIn: getExpiresIn(),
  });
}

function verifyToken(token) {
  return jwt.verify(token, getSecret(), { algorithms: ["HS256"] });
}

module.exports = { getExpiresIn, getSecret, signToken, verifyToken };
