const AppError = require("../utils/AppError");

function notFoundHandler(req, res, next) {
  next(new AppError(404, "NOT_FOUND", "Route not found."));
}

function errorHandler(err, req, res, next) {
  let statusCode = 500;
  let code = "INTERNAL_ERROR";
  let message = "An unexpected error occurred.";
  let details;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    details = err.details;
  } else if (err.name === "CastError") {
    statusCode = 400;
    code = "INVALID_ID";
    message = "The provided ID is invalid.";
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    message = "The provided data is invalid.";
    details = Object.values(err.errors).map((error) => ({
      field: error.path,
      message: error.message,
    }));
  } else if (err.code === 11000) {
    statusCode = 409;
    code = "CONFLICT";
    message = "A record with the provided value already exists.";
  }

  const error = { code, message };
  if (details) {
    error.details = details;
  }

  res.status(statusCode).json({ error });
}

module.exports = { errorHandler, notFoundHandler };
