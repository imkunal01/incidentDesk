const mongoose = require("mongoose");
const AppError = require("./AppError");

const SEVERITIES = ["SEV1", "SEV2", "SEV3"];
const STATUSES = ["Open", "Acknowledged", "Resolved"];
const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isValidObjectId(value) {
  return (
    typeof value === "string" &&
    OBJECT_ID_REGEX.test(value) &&
    mongoose.Types.ObjectId.isValid(value)
  );
}

function assertValidObjectId(value, field = "id") {
  if (!isValidObjectId(value)) {
    throw new AppError(400, "INVALID_ID", "The provided ID is invalid.", [
      { field, message: "Must be a valid 24-character hex ObjectId." },
    ]);
  }
}

function validateRegisterInput(body) {
  if (!isPlainObject(body)) {
    throw new AppError(400, "VALIDATION_ERROR", "Request body must be a JSON object.");
  }

  const details = [];
  let name = "";
  let email = "";
  let password = "";

  if (typeof body.name !== "string" || body.name.trim().length === 0) {
    details.push({ field: "name", message: "Name is required." });
  } else if (body.name.trim().length > 80) {
    details.push({ field: "name", message: "Name must be at most 80 characters." });
  } else {
    name = body.name.trim();
  }

  if (typeof body.email !== "string" || body.email.trim().length === 0) {
    details.push({ field: "email", message: "Email is required." });
  } else {
    const normalizedEmail = body.email.trim().toLowerCase();
    if (normalizedEmail.length > 254 || !EMAIL_REGEX.test(normalizedEmail)) {
      details.push({ field: "email", message: "Must be a valid email address." });
    } else {
      email = normalizedEmail;
    }
  }

  if (typeof body.password !== "string" || body.password.length < 8) {
    details.push({
      field: "password",
      message: "Password must be at least 8 characters.",
    });
  } else if (body.password.length > 128) {
    details.push({
      field: "password",
      message: "Password must be at most 128 characters.",
    });
  } else {
    password = body.password;
  }

  if (details.length > 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid registration data.", details);
  }

  return { name, email, password };
}

function validateLoginInput(body) {
  if (!isPlainObject(body)) {
    throw new AppError(400, "VALIDATION_ERROR", "Request body must be a JSON object.");
  }

  const details = [];
  let email = "";
  let password = "";

  if (typeof body.email !== "string" || body.email.trim().length === 0) {
    details.push({ field: "email", message: "Email is required." });
  } else {
    const normalizedEmail = body.email.trim().toLowerCase();
    if (normalizedEmail.length > 254 || !EMAIL_REGEX.test(normalizedEmail)) {
      details.push({ field: "email", message: "Must be a valid email address." });
    } else {
      email = normalizedEmail;
    }
  }

  if (typeof body.password !== "string" || body.password.length === 0) {
    details.push({ field: "password", message: "Password is required." });
  } else {
    password = body.password;
  }

  if (details.length > 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid login data.", details);
  }

  return { email, password };
}

function validateCreateIncidentInput(body) {
  if (!isPlainObject(body)) {
    throw new AppError(400, "VALIDATION_ERROR", "Request body must be a JSON object.");
  }

  const details = [];
  let title = "";
  let service = "";
  let severity = "";
  let description = "";

  if (typeof body.title !== "string" || body.title.trim().length === 0) {
    details.push({ field: "title", message: "Title is required." });
  } else if (body.title.trim().length > 120) {
    details.push({ field: "title", message: "Title must be at most 120 characters." });
  } else {
    title = body.title.trim();
  }

  if (typeof body.service !== "string" || body.service.trim().length === 0) {
    details.push({ field: "service", message: "Service is required." });
  } else if (body.service.trim().length > 80) {
    details.push({ field: "service", message: "Service must be at most 80 characters." });
  } else {
    service = body.service.trim();
  }

  if (typeof body.severity !== "string" || !SEVERITIES.includes(body.severity)) {
    details.push({
      field: "severity",
      message: "Must be SEV1, SEV2, or SEV3.",
    });
  } else {
    severity = body.severity;
  }

  if (typeof body.description !== "string" || body.description.trim().length === 0) {
    details.push({ field: "description", message: "Description is required." });
  } else if (body.description.trim().length > 2000) {
    details.push({
      field: "description",
      message: "Description must be at most 2000 characters.",
    });
  } else {
    description = body.description.trim();
  }

  if (details.length > 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid incident data.", details);
  }

  return { title, service, severity, description };
}

function validateAssignInput(body) {
  if (!isPlainObject(body)) {
    throw new AppError(400, "VALIDATION_ERROR", "Request body must be a JSON object.");
  }

  if (!isValidObjectId(body.assigneeId)) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid assignee ID.", [
      { field: "assigneeId", message: "Must be a valid user ObjectId." },
    ]);
  }

  return { assigneeId: body.assigneeId };
}

function validateIncidentFilters(query, { allowStatus = true } = {}) {
  const details = [];
  const filter = {};

  if (allowStatus && query.status !== undefined && query.status !== "") {
    if (typeof query.status !== "string" || !STATUSES.includes(query.status)) {
      details.push({
        field: "status",
        message: "Must be Open, Acknowledged, or Resolved.",
      });
    } else {
      filter.status = query.status;
    }
  }

  if (query.severity !== undefined && query.severity !== "") {
    if (typeof query.severity !== "string" || !SEVERITIES.includes(query.severity)) {
      details.push({
        field: "severity",
        message: "Must be SEV1, SEV2, or SEV3.",
      });
    } else {
      filter.severity = query.severity;
    }
  }

  if (query.service !== undefined && query.service !== "") {
    if (typeof query.service !== "string") {
      details.push({
        field: "service",
        message: "Service filter must be a string.",
      });
    } else {
      const trimmed = query.service.trim();
      if (trimmed.length > 80) {
        details.push({
          field: "service",
          message: "Service filter must be at most 80 characters.",
        });
      } else if (trimmed.length > 0) {
        filter.service = trimmed;
      }
    }
  }

  if (details.length > 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid query filters.", details);
  }

  return filter;
}

module.exports = {
  SEVERITIES,
  STATUSES,
  isValidObjectId,
  assertValidObjectId,
  validateRegisterInput,
  validateLoginInput,
  validateCreateIncidentInput,
  validateAssignInput,
  validateIncidentFilters,
};
