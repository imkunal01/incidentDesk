require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const { validateRegisterInput } = require("../utils/validate");

async function upsertAdmin({ name, email, password }) {
  const credentials = validateRegisterInput({ name, email, password });
  const { name: validName, email: validEmail, password: validPassword } = credentials;
  const passwordHash = await bcrypt.hash(validPassword, 10);

  return User.findOneAndUpdate(
    { email: validEmail },
    { $set: { name: validName, email: validEmail, passwordHash, role: "admin" } },
    {
      returnDocument: "after",
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );
}

async function seedAdmin() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI must be configured.");
  }

  await mongoose.connect(process.env.MONGO_URI);
  await upsertAdmin({
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  console.log("Admin account seeded.");
}

if (require.main === module) {
  seedAdmin()
    .catch((error) => {
      const code = error.code ? `, code ${error.code}` : "";
      console.error(`Admin seed failed (${error.name}${code}).`);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect();
    });
}

module.exports = { seedAdmin, upsertAdmin };
