const express = require("express");
const {
  acknowledgeIncident,
  assignIncident,
  createIncident,
  getIncident,
  listIncidents,
  resolveIncident,
} = require("../controllers/incidentController");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth);
router.post("/", createIncident);
router.get("/", listIncidents);
router.patch(
  "/:id/acknowledge",
  requireRole("engineer", "admin"),
  acknowledgeIncident,
);
router.patch("/:id/resolve", requireRole("engineer", "admin"), resolveIncident);
router.patch("/:id/assign", requireRole("admin"), assignIncident);
router.get("/:id", getIncident);

module.exports = router;
