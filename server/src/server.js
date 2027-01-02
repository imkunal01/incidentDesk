require("dotenv").config();

const mongoose = require("mongoose");
const app = require("./app");
const { connectDB } = require("./config/db");
const { getJwtSecret } = require("./utils/jwt");
const logger = require("./utils/logger");

function startServer() {
  try {
    getJwtSecret();
  } catch (error) {
    logger.error(`[startup] ${error.message}`);
    process.exitCode = 1;
    return null;
  }

  const port = process.env.PORT || 5000;
  const server = app.listen(port, "0.0.0.0");

  server.once("listening", () => {
    logger.info(`[health] IncidentDesk API: healthy (listening on port ${port})`);
    connectDB(process.env.MONGO_URI)
      .then(() =>
        logger.info(
          `[health] MongoDB: healthy (db: ${mongoose.connection.db.databaseName})`,
        ),
      )
      .catch(() => {
        logger.error(
          "[health] MongoDB: unhealthy; API is available and /api/health reports degraded status.",
        );
      });
  });

  server.once("error", (error) => {
    logger.error("[health] IncidentDesk API: unhealthy");
    logger.error(`Unable to start IncidentDesk API: ${error.message}`);
    process.exitCode = 1;
  });

  function shutdown(signal) {
    logger.info(`[shutdown] Received ${signal}; closing server.`);
    server.close(() => {
      mongoose
        .disconnect()
        .finally(() => {
          logger.info("[shutdown] Shutdown complete.");
        });
    });
  }

  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));

  return server;
}

startServer();
