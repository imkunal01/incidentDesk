const mongoose = require("mongoose");
const AppError = require("./AppError");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BCRYPT_BYTES = 72;

function invalid(fields) {
  throw new AppError(400, "VALIDATION_ERROR", "The provided data is invalid.", fields);
}

function validateRegisterInput(body) {
  const details = [];
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!name || name.length > 80) {
    details.push({ field: "name", message: "Must be between 1 and 80 characters." });
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    details.push({ field: "email", message: "Must be a valid email address." });
  }
  if (
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > MAX_BCRYPT_BYTES
  ) {
    details.push({ field: "password", message: "Must be 8 or more characters and at most 72 bytes." });
  }
  if (details.length) {
    invalid(details);
  }

  return { name, email, password };
}

function validateLoginInput(body) {
  const details = [];
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    details.push({ field: "email", message: "Must be a valid email address." });
  }
  if (!password || Buffer.byteLength(password, "utf8") > MAX_BCRYPT_BYTES) {
    details.push({ field: "password", message: "Must be provided and at most 72 bytes." });
  }
  if (details.length) {
    invalid(details);
  }

  return { email, password };
}

function validateIncidentInput(body) {
  const details = [];
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const service = typeof body?.service === "string" ? body.service.trim() : "";
  const severity = typeof body?.severity === "string" ? body.severity : "";
  const description =
    typeof body?.description === "string" ? body.description.trim() : "";

  if (!title || title.length > 120) {
    details.push({ field: "title", message: "Must be between 1 and 120 characters." });
  }
  if (!service || service.length > 80) {
    details.push({ field: "service", message: "Must be between 1 and 80 characters." });
  }
  if (!["SEV1", "SEV2", "SEV3"].includes(severity)) {
    details.push({ field: "severity", message: "Must be SEV1, SEV2, or SEV3." });
  }
  if (!description || description.length > 2000) {
    details.push({
      field: "description",
      message: "Must be between 1 and 2000 characters.",
    });
  }
  if (details.length) {
    invalid(details);
  }

  return { title, service, severity, description };
}

function validateAssigneeInput(body) {
  const assigneeId =
    typeof body?.assigneeId === "string" ? body.assigneeId.trim() : "";

  if (!mongoose.isValidObjectId(assigneeId)) {
    invalid([
      {
        field: "assigneeId",
        message: "Must be a valid user ID.",
      },
    ]);
  }

  return { assigneeId };
}

function validateIncidentFilters(query, allowedFields = ["status", "severity", "service"]) {
  const details = [];
  const filters = {};
  const allowed = new Set(allowedFields);

  for (const field of Object.keys(query || {})) {
    if (!allowed.has(field)) {
      details.push({ field, message: "This filter is not supported." });
    }
  }

  for (const field of allowedFields) {
    if (query?.[field] === undefined) {
      continue;
    }
    if (typeof query[field] !== "string") {
      details.push({ field, message: "Must be provided once as a string." });
      continue;
    }

    const value = query[field].trim();
    if (!value) {
      details.push({ field, message: "Must not be empty." });
    } else if (field === "status" && !["Open", "Acknowledged", "Resolved"].includes(value)) {
      details.push({ field, message: "Must be Open, Acknowledged, or Resolved." });
    } else if (field === "severity" && !["SEV1", "SEV2", "SEV3"].includes(value)) {
      details.push({ field, message: "Must be SEV1, SEV2, or SEV3." });
    } else if (field === "service" && value.length > 80) {
      details.push({ field, message: "Must be at most 80 characters." });
    } else {
      filters[field] = value;
    }
  }

  if (details.length) {
    invalid(details);
  }

  return filters;
}

module.exports = {
  validateAssigneeInput,
  validateIncidentFilters,
  validateIncidentInput,
  validateLoginInput,
  validateRegisterInput,
};
