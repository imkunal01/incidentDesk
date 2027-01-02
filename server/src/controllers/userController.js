const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const { serializeUserSummary } = require("../utils/serialize");

const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find({})
    .select("name email role")
    .sort({ name: 1, email: 1 });

  res.status(200).json({ users: users.map(serializeUserSummary) });
});

module.exports = { listUsers };
