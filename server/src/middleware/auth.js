const User = require("../models/User");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { verifyToken } = require("../utils/jwt");
const { isValidObjectId } = require("../utils/validate");

const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || typeof header !== "string" || !header.startsWith("Bearer ")) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication token is required.");
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication token is required.");
  }

  const payload = verifyToken(token);
  if (!payload || !isValidObjectId(payload.sub)) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid authentication token.");
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Authenticated user no longer exists.");
  }

  req.user = user;
  next();
});

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, "FORBIDDEN", "You do not have permission to perform this action."),
      );
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };
