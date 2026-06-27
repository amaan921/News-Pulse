const morgan = require("morgan");

function requestLogger() {
  const fmt = process.env.NODE_ENV === "production" ? "combined" : "dev";
  return morgan(fmt);
}

module.exports = requestLogger;
