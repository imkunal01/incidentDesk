const mongoose = require("mongoose");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { verifyToken } = require("../utils/jwt");
const User = require("../models/User");

const requireAuth = asyncHandler(async (req, res, next) => {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    return next(new AppError(401, "UNAUTHORIZED", "Authentication is required."));
  }

  let payload;
  try {
    payload = verifyToken(match[1]);
  } catch {
    return next(new AppError(401, "UNAUTHORIZED", "Authentication is required."));
  }
  if (typeof payload.sub !== "string" || !mongoose.isValidObjectId(payload.sub)) {
    return next(new AppError(401, "UNAUTHORIZED", "Authentication is required."));
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    return next(new AppError(401, "UNAUTHORIZED", "Authentication is required."));
  }

  req.user = user;
  return next();
});

function requireRole(...roles) {
  return function checkRole(req, res, next) {
    if (!req.user) {
      return next(new AppError(401, "UNAUTHORIZED", "Authentication is required."));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, "FORBIDDEN", "You do not have permission to do this."));
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };
