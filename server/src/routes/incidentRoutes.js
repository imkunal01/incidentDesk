const express = require("express");
const {
  createIncident,
  listIncidents,
  getIncident,
  acknowledgeIncident,
  resolveIncident,
  assignIncident,
} = require("../controllers/incidentController");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth);

router.post("/", createIncident);
router.get("/", listIncidents);
router.get("/:id", getIncident);
router.patch("/:id/acknowledge", acknowledgeIncident);
router.patch("/:id/resolve", resolveIncident);
router.patch("/:id/assign", requireRole("admin"), assignIncident);

module.exports = router;
