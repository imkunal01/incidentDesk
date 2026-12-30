require("dotenv").config();

const app = require("./app");
const { connectDB } = require("./config/db");
const logger = require("./utils/logger");

function startServer() {
  const port = process.env.PORT || 5000;
  const server = app.listen(port);

  server.once("listening", () => {
    logger.info(`[health] IncidentDesk API: healthy (listening on port ${port})`);
    connectDB(process.env.MONGO_URI)
      .then(() => logger.info("[health] MongoDB: healthy"))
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

  return server;
}

startServer();
