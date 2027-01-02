const bcrypt = require("bcryptjs");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { signToken } = require("../utils/jwt");
const { serializeUser } = require("../utils/serialize");
const {
  validateRegisterInput,
  validateLoginInput,
} = require("../utils/validate");

const BCRYPT_SALT_ROUNDS = 12;

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = validateRegisterInput(req.body);

  const existing = await User.findOne({ email }).select("_id");
  if (existing) {
    throw new AppError(409, "CONFLICT", "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
  // Role is always forced to "engineer"; any client-supplied role is ignored.
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: "engineer",
  });

  const token = signToken(user);
  res.status(201).json({ token, user: serializeUser(user) });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = validateLoginInput(req.body);

  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid email or password.");
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid email or password.");
  }

  const token = signToken(user);
  res.status(200).json({ token, user: serializeUser(user) });
});

const me = asyncHandler(async (req, res) => {
  res.status(200).json({ user: serializeUser(req.user) });
});

module.exports = { register, login, me };
