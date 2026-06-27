require("dotenv").config();

const express = require("express");
const cors    = require("cors");

const requestLogger = require("./src/middleware/requestLogger");
const errorHandler  = require("./src/middleware/errorHandler");

const clustersRouter = require("./src/routes/clusters");
const timelineRouter = require("./src/routes/timeline");
const ingestRouter   = require("./src/routes/ingest");
const sourcesRouter  = require("./src/routes/sources");

const { closeDb } = require("./src/db");

const app  = express();
const PORT = parseInt(process.env.PORT, 10) || 4000;

app.use(cors());
app.use(express.json());
app.use(requestLogger());

// Health check
app.get("/health", (_req, res) => {
  res.json({ ok: true, uptime: process.uptime() });
});

// API routes
app.use("/clusters", clustersRouter);
app.use("/timeline", timelineRouter);
app.use("/ingest",   ingestRouter);
app.use("/sources",  sourcesRouter);

// 404
app.use((_req, res) => {
  res.status(404).json({ ok: false, error: { status: 404, message: "Not found" } });
});

app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`\n🚀 News Pulse API running → http://localhost:${PORT}\n`);
});

// Graceful shutdown
function shutdown(signal) {
  console.log(`\n[server] ${signal} received — shutting down`);
  server.close(() => {
    closeDb();
    process.exit(0);
  });
}

process.on("SIGINT",  () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
