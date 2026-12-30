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

module.exports = { validateLoginInput, validateRegisterInput };
