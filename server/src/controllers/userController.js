const asyncHandler = require("../utils/asyncHandler");
const User = require("../models/User");

const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find()
    .select("name email role")
    .sort({ name: 1, _id: 1 });

  res.json({
    users: users.map((user) => ({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    })),
  });
});

module.exports = { listUsers };
