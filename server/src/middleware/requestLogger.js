const morgan = require("morgan");
const logger = require("../utils/logger");

morgan.token("path", (req) => {
  if (!req.route) {
    return "[unmatched]";
  }

  return `${req.baseUrl}${req.route.path}`;
});

const requestLogger = morgan(":method :path :status :response-time ms", {
  stream: {
    write(message) {
      logger.info(message.trim());
    },
  },
});

module.exports = requestLogger;
