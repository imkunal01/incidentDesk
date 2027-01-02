require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const User = require("../models/User");
const logger = require("../utils/logger");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_SALT_ROUNDS = 12;

async function seedAdmin() {
  const mongoUri = process.env.MONGO_URI;
  const adminName = (process.env.ADMIN_NAME || "").trim();
  const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "";

  if (!mongoUri) {
    throw new Error("MONGO_URI is required to run the seed script.");
  }
  if (!adminName || adminName.length > 80) {
    throw new Error("ADMIN_NAME must be set (1-80 characters).");
  }
  if (!adminEmail || !EMAIL_REGEX.test(adminEmail)) {
    throw new Error("ADMIN_EMAIL must be a valid email address.");
  }
  if (adminPassword.length < 8 || adminPassword.length > 128) {
    throw new Error("ADMIN_PASSWORD must be between 8 and 128 characters.");
  }

  await connectDB(mongoUri);

  try {
    const existing = await User.findOne({ email: adminEmail }).select("role email");
    if (existing) {
      if (existing.role !== "admin") {
        throw new Error(
          `A non-admin account already exists for ${adminEmail}. Refusing to overwrite role.`,
        );
      }
      logger.info(`[seed] Admin account already exists for ${adminEmail}; skipping.`);
      return;
    }

    const passwordHash = await bcrypt.hash(adminPassword, BCRYPT_SALT_ROUNDS);
    await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: "admin",
    });

    logger.info(`[seed] Admin account created for ${adminEmail}.`);
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin().catch((error) => {
  logger.error(`[seed] Failed: ${error.message}`);
  process.exitCode = 1;
});
