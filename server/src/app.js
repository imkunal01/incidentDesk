require("dotenv").config();

const cors = require("cors");
const express = require("express");
const { errorHandler, notFoundHandler } = require("./middleware/errorHandler");
const requestLogger = require("./middleware/requestLogger");
const healthRoutes = require("./routes/healthRoutes");

const app = express();

app.use(requestLogger);
app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.use(express.json());
app.use("/api/health", healthRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
