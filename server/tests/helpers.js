const bcrypt = require("bcryptjs");
const User = require("../src/models/User");
const { signToken } = require("../src/utils/jwt");

let cachedHash = null;

async function createTestUser({
  name = "Test Engineer",
  email,
  password = "Password123!",
  role = "engineer",
}) {
  if (!cachedHash && password === "Password123!") {
    cachedHash = await bcrypt.hash(password, 4);
  }
  const passwordHash =
    password === "Password123!" ? cachedHash : await bcrypt.hash(password, 4);

  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
  });
  const token = signToken(user);
  return { user, token };
}

module.exports = { createTestUser };
