const mongoose = require("mongoose");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { validateIncidentInput } = require("../utils/validate");
const Incident = require("../models/Incident");

function serializeIncident(incident) {
  return {
    id: incident._id.toString(),
    title: incident.title,
    service: incident.service,
    severity: incident.severity,
    description: incident.description,
    status: incident.status,
    createdBy: incident.createdBy,
    assignee: incident.assignee,
    acknowledgedAt: incident.acknowledgedAt,
    resolvedAt: incident.resolvedAt,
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
  const incident = await Incident.create({
    ...incidentInput,
    createdBy: req.user._id,
  });

  const populated = await Incident.findById(incident._id)
    .populate("createdBy", "id name email role createdAt")
    .populate("assignee", "id name email role createdAt");

  res.status(201).json({ incident: serializeIncident(populated) });
});

const listIncidents = asyncHandler(async (req, res) => {
  const incidents = await Incident.find()
    .populate("createdBy", "id name email role createdAt")
    .populate("assignee", "id name email role createdAt")
    .sort({ createdAt: -1 });

  res.json({ incidents: incidents.map(serializeIncident) });
});

const getIncident = asyncHandler(async (req, res) => {
  validateIncidentId(req.params.id);
  const incident = await Incident.findById(req.params.id)
    .populate("createdBy", "id name email role createdAt")
    .populate("assignee", "id name email role createdAt");

  if (!incident) {
    throw new AppError(404, "NOT_FOUND", "Incident not found.");
  }

  res.json({ incident: serializeIncident(incident) });
});

module.exports = { createIncident, getIncident, listIncidents };
