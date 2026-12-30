const chalk = require("chalk");
const { createLogger, format, transports } = require("winston");

const logger = createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: format.combine(
    format.timestamp({ format: "YYYY-MM-DD HH:mm:ss.SSS" }),
    format.printf(({ level, message, timestamp }) => {
      const status = Number(message.match(/\s(\d{3})\s/)?.[1]);
      const colorize =
        status >= 500 || level === "error"
          ? chalk.red
          : status >= 400 || level === "warn"
            ? chalk.yellow
            : chalk.green;

      return `${chalk.gray(timestamp)} ${colorize(`[${level.toUpperCase()}] ${message}`)}`;
    }),
  ),
  transports: [new transports.Console()],
});

module.exports = logger;
