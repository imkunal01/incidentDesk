const express = require("express");
const {
  createIncident,
  getIncident,
  listIncidents,
} = require("../controllers/incidentController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth);
router.post("/", createIncident);
router.get("/", listIncidents);
router.get("/:id", getIncident);

module.exports = router;
