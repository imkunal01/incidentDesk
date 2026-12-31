const express = require("express");
const { login, me, register } = require("../controllers/authController");
const { requireAuth } = require("../middleware/auth");
const { createAuthRateLimiter } = require("../middleware/authRateLimit");

const router = express.Router();

const registrationLimiter = createAuthRateLimiter();
const loginLimiter = createAuthRateLimiter();

router.post("/register", registrationLimiter, register);
router.post("/login", loginLimiter, login);
router.get("/me", requireAuth, me);

module.exports = router;
