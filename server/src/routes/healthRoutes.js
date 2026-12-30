const express = require("express");
const mongoose = require("mongoose");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.get(
  "/",
  asyncHandler(async (req, res) => {
    let mongoHealthy = false;
    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
      try {
        await mongoose.connection.db.command({ ping: 1 });
        mongoHealthy = true;
      } catch {
        mongoHealthy = false;
      }
    }

    const services = {
      api: "healthy",
      mongodb: mongoHealthy ? "healthy" : "unhealthy",
    };
    const healthy = mongoHealthy;

    res.status(healthy ? 200 : 503).json({
      status: healthy ? "ok" : "degraded",
      services,
    });
  }),
);

module.exports = router;
