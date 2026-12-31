const express = require("express");
const { listUsers } = require("../controllers/userController");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/", requireAuth, requireRole("admin"), listUsers);

module.exports = router;
