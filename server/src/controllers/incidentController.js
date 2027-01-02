const Incident = require("../models/Incident");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { serializeIncident } = require("../utils/serialize");
const {
  assertValidObjectId,
  validateCreateIncidentInput,
  validateAssignInput,
  validateIncidentFilters,
} = require("../utils/validate");

const POPULATE_FIELDS = [
  { path: "createdBy", select: "name email role" },
  { path: "assignee", select: "name email role" },
  { path: "timeline.by", select: "name email role" },
];

const createIncident = asyncHandler(async (req, res) => {
  const { title, service, severity, description } = validateCreateIncidentInput(
    req.body,
  );
  const now = new Date();

  const incident = await Incident.create({
    title,
    service,
    severity,
    description,
    status: "Open",
    createdBy: req.user._id,
    assignee: null,
    acknowledgedAt: null,
    resolvedAt: null,
    timeline: [{ action: "created", by: req.user._id, at: now }],
  });

  await incident.populate(POPULATE_FIELDS);
  res.status(201).json({ incident: serializeIncident(incident) });
});

const listIncidents = asyncHandler(async (req, res) => {
  const filter = validateIncidentFilters(req.query, { allowStatus: true });

  const incidents = await Incident.find(filter)
    .sort({ createdAt: -1 })
    .populate(POPULATE_FIELDS);

  res.status(200).json({ incidents: incidents.map(serializeIncident) });
});

const getIncident = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id);

  const incident = await Incident.findById(req.params.id).populate(POPULATE_FIELDS);
  if (!incident) {
    throw new AppError(404, "NOT_FOUND", "Incident not found.");
  }

  res.status(200).json({ incident: serializeIncident(incident) });
});

const acknowledgeIncident = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id);
  const now = new Date();

  const incident = await Incident.findOneAndUpdate(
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
    { returnDocument: "after" },
  ).populate(POPULATE_FIELDS);

  if (!incident) {
    const existing = await Incident.findById(req.params.id).select("status");
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Incident not found.");
    }
    throw new AppError(
      409,
      "CONFLICT",
      `Cannot acknowledge an incident with status "${existing.status}".`,
    );
  }

  res.status(200).json({ incident: serializeIncident(incident) });
});

const resolveIncident = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id);
  const now = new Date();

  const filter =
    req.user.role === "admin"
      ? { _id: req.params.id, status: "Acknowledged" }
      : { _id: req.params.id, status: "Acknowledged", assignee: req.user._id };

  const incident = await Incident.findOneAndUpdate(
    filter,
    {
      $set: {
        status: "Resolved",
        resolvedAt: now,
      },
      $push: {
        timeline: { action: "resolved", by: req.user._id, at: now },
      },
    },
    { returnDocument: "after" },
  ).populate(POPULATE_FIELDS);

  if (!incident) {
    const existing = await Incident.findById(req.params.id).select("status assignee");
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Incident not found.");
    }
    if (existing.status !== "Acknowledged") {
      throw new AppError(
        409,
        "CONFLICT",
        `Cannot resolve an incident with status "${existing.status}".`,
      );
    }
    throw new AppError(
      403,
      "FORBIDDEN",
      "Engineers can only resolve incidents assigned to them.",
    );
  }

  res.status(200).json({ incident: serializeIncident(incident) });
});

const assignIncident = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id);
  const { assigneeId } = validateAssignInput(req.body);

  const targetUser = await User.findById(assigneeId).select("_id");
  if (!targetUser) {
    throw new AppError(404, "NOT_FOUND", "Target user not found.");
  }

  const now = new Date();
  const incident = await Incident.findOneAndUpdate(
    { _id: req.params.id, status: "Acknowledged" },
    {
      $set: { assignee: targetUser._id },
      $push: {
        timeline: { action: "reassigned", by: req.user._id, at: now },
      },
    },
    { returnDocument: "after" },
  ).populate(POPULATE_FIELDS);

  if (!incident) {
    const existing = await Incident.findById(req.params.id).select("status");
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Incident not found.");
    }
    throw new AppError(
      409,
      "CONFLICT",
      `Cannot reassign an incident with status "${existing.status}".`,
    );
  }

  res.status(200).json({ incident: serializeIncident(incident) });
});

module.exports = {
  createIncident,
  listIncidents,
  getIncident,
  acknowledgeIncident,
  resolveIncident,
  assignIncident,
};
