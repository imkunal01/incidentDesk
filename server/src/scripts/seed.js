require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const User = require("../models/User");
const logger = require("../utils/logger");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_SALT_ROUNDS = 12;

function validateSeedAccount({ label, name, email, password }) {
  if (!name || name.length > 80) {
    throw new Error(`${label}_NAME must be set (1-80 characters).`);
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    throw new Error(`${label}_EMAIL must be a valid email address.`);
  }
  if (password.length < 8 || password.length > 128) {
    throw new Error(`${label}_PASSWORD must be between 8 and 128 characters.`);
  }
}

async function seedAccount({ label, name, email, password, role }) {
  const existing = await User.findOne({ email }).select("role email");
  if (existing) {
    if (existing.role !== role) {
      throw new Error(
        `A ${existing.role} account already exists for ${email}. Refusing to change role to ${role}.`,
      );
    }
    logger.info(`[seed] ${label} account already exists for ${email}; skipping.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
  await User.create({ name, email, passwordHash, role });
  logger.info(`[seed] ${label} account created for ${email}.`);
}

async function runSeed() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI is required to run the seed script.");
  }

  const admin = {
    label: "ADMIN",
    name: (process.env.ADMIN_NAME || "").trim(),
    email: (process.env.ADMIN_EMAIL || "").trim().toLowerCase(),
    password: process.env.ADMIN_PASSWORD || "",
    role: "admin",
  };
  validateSeedAccount(admin);

  const hasEngineerConfig = Boolean(
    process.env.ENGINEER_NAME ||
      process.env.ENGINEER_EMAIL ||
      process.env.ENGINEER_PASSWORD,
  );
  let engineer = null;
  if (hasEngineerConfig) {
    engineer = {
      label: "ENGINEER",
      name: (process.env.ENGINEER_NAME || "").trim(),
      email: (process.env.ENGINEER_EMAIL || "").trim().toLowerCase(),
      password: process.env.ENGINEER_PASSWORD || "",
      role: "engineer",
    };
    validateSeedAccount(engineer);
  }

  await connectDB(mongoUri);

  try {
    await seedAccount(admin);
    if (engineer) {
      await seedAccount(engineer);
    }
  } finally {
    await mongoose.disconnect();
  }
}

runSeed().catch((error) => {
  logger.error(`[seed] Failed: ${error.message}`);
  process.exitCode = 1;
});
