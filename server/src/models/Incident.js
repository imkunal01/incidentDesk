const mongoose = require("mongoose");

const timelineEntrySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ["created", "acknowledged", "reassigned", "resolved"],
      required: true,
    },
    by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    at: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  { _id: true },
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    service: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    severity: {
      type: String,
      enum: ["SEV1", "SEV2", "SEV3"],
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: ["Open", "Acknowledged", "Resolved"],
      default: "Open",
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    acknowledgedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    timeline: {
      type: [timelineEntrySchema],
      default: [],
    },
  },
  { timestamps: true },
);

incidentSchema.index({ status: 1, severity: 1 });
incidentSchema.index({ service: 1 });
incidentSchema.index({ assignee: 1 });
incidentSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Incident", incidentSchema);
