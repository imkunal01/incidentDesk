const mongoose = require("mongoose");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const {
  validateAssigneeInput,
  validateIncidentFilters,
  validateIncidentInput,
} = require("../utils/validate");
const Incident = require("../models/Incident");
const User = require("../models/User");

function populateIncident(query) {
  return query
    .populate("createdBy", "id name email role createdAt")
    .populate("assignee", "id name email role createdAt")
    .populate("timeline.by", "id name email role createdAt");
}

function serializeUser(user) {
  if (!user) {
    return null;
  }
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function serializeIncident(incident) {
  return {
    id: incident._id.toString(),
    title: incident.title,
    service: incident.service,
    severity: incident.severity,
    description: incident.description,
    status: incident.status,
    createdBy: serializeUser(incident.createdBy),
    assignee: serializeUser(incident.assignee),
    acknowledgedAt: incident.acknowledgedAt,
    resolvedAt: incident.resolvedAt,
    timeline: incident.timeline.map(({ action, by, at }) => ({
      action,
      by: serializeUser(by),
      at,
    })),
    createdAt: incident.createdAt,
    updatedAt: incident.updatedAt,
  };
}

function validateIncidentId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, "INVALID_ID", "The provided ID is invalid.");
  }
}

const createIncident = asyncHandler(async (req, res) => {
  const incidentInput = validateIncidentInput(req.body);
  const createdAt = new Date();
  const incident = await Incident.create({
    ...incidentInput,
    createdBy: req.user._id,
    timeline: [{ action: "created", by: req.user._id, at: createdAt }],
  });

  const populated = await populateIncident(Incident.findById(incident._id));

  res.status(201).json({ incident: serializeIncident(populated) });
});

const listIncidents = asyncHandler(async (req, res) => {
  const filters = validateIncidentFilters(req.query);
  const incidents = await populateIncident(
    Incident.find(filters).sort({ createdAt: -1 }),
  );

  res.json({ incidents: incidents.map(serializeIncident) });
});

const getIncident = asyncHandler(async (req, res) => {
  validateIncidentId(req.params.id);
  const incident = await populateIncident(Incident.findById(req.params.id));

  if (!incident) {
    throw new AppError(404, "NOT_FOUND", "Incident not found.");
  }

  res.json({ incident: serializeIncident(incident) });
});

async function getMissingOrConflict(id, conflictMessage) {
  const current = await Incident.findById(id);
  if (!current) {
    throw new AppError(404, "NOT_FOUND", "Incident not found.");
  }
  throw new AppError(409, "CONFLICT", conflictMessage);
}

const acknowledgeIncident = asyncHandler(async (req, res) => {
  validateIncidentId(req.params.id);
  const now = new Date();
  const updated = await populateIncident(
    Incident.findOneAndUpdate(
      { _id: req.params.id, status: "Open" },
      {
        $set: {
          status: "Acknowledged",
          assignee: req.user._id,
          acknowledgedAt: now,
        },
        $push: {
          timeline: { action: "acknowledged", by: req.user._id, at: now },
        },
      },
      { returnDocument: "after", runValidators: true },
    ),
  );

  if (!updated) {
    await getMissingOrConflict(
      req.params.id,
      "Only open incidents can be acknowledged.",
    );
  }

  res.json({ incident: serializeIncident(updated) });
});

const resolveIncident = asyncHandler(async (req, res) => {
  validateIncidentId(req.params.id);
  const now = new Date();
  const filter = { _id: req.params.id, status: "Acknowledged" };
  if (req.user.role === "engineer") {
    filter.assignee = req.user._id;
  }

  const updated = await populateIncident(
    Incident.findOneAndUpdate(
      filter,
      {
        $set: { status: "Resolved", resolvedAt: now },
        $push: {
          timeline: { action: "resolved", by: req.user._id, at: now },
        },
      },
      { returnDocument: "after", runValidators: true },
    ),
  );

  if (!updated) {
    const current = await Incident.findById(req.params.id);
    if (!current) {
      throw new AppError(404, "NOT_FOUND", "Incident not found.");
    }
    if (current.status !== "Acknowledged") {
      throw new AppError(
        409,
        "CONFLICT",
        "Only acknowledged incidents can be resolved.",
      );
    }
    if (req.user.role === "engineer") {
      throw new AppError(
        403,
        "FORBIDDEN",
        "Only the assigned engineer can resolve this incident.",
      );
    }
    throw new AppError(409, "CONFLICT", "The incident could not be resolved.");
  }

  res.json({ incident: serializeIncident(updated) });
});

const assignIncident = asyncHandler(async (req, res) => {
  validateIncidentId(req.params.id);
  const { assigneeId } = validateAssigneeInput(req.body);
  const assignee = await User.findById(assigneeId);
  if (!assignee) {
    throw new AppError(404, "NOT_FOUND", "Assignee not found.");
  }

  const now = new Date();
  const updated = await populateIncident(
    Incident.findOneAndUpdate(
      { _id: req.params.id, status: "Acknowledged" },
      {
        $set: { assignee: assignee._id },
        $push: {
          timeline: { action: "reassigned", by: req.user._id, at: now },
        },
      },
      { returnDocument: "after", runValidators: true },
    ),
  );

  if (!updated) {
    await getMissingOrConflict(
      req.params.id,
      "Only acknowledged incidents can be assigned.",
    );
  }

  res.json({ incident: serializeIncident(updated) });
});

module.exports = {
  acknowledgeIncident,
  assignIncident,
  createIncident,
  getIncident,
  listIncidents,
  resolveIncident,
};
