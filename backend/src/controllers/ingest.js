const { spawn } = require("child_process");
const path = require("path");
const { v4: uuidv4 } = require("uuid");

// In-memory job tracker
const jobs = new Map();

// POST /ingest/trigger — spawn the Python scraper and return a job ID
function triggerIngest(req, res, next) {
  try {
    const pythonBin     = path.resolve(__dirname, "../../", process.env.PYTHON_BIN     || "../scraper/venv/bin/python");
    const scraperScript = path.resolve(__dirname, "../../", process.env.SCRAPER_SCRIPT  || "../scraper/main.py");

    const jobId = uuidv4();
    const job = {
      id: jobId,
      status: "running",
      startedAt: new Date().toISOString(),
      finishedAt: null,
      logs: [],
      exitCode: null,
    };
    jobs.set(jobId, job);

    console.log(`[ingest] job ${jobId} — spawning scraper`);

    const child = spawn(pythonBin, [scraperScript], {
      cwd: path.resolve(__dirname, "../../", "../scraper"),
      env: { ...process.env },
      stdio: ["ignore", "pipe", "pipe"],
    });

    child.stdout.on("data", (chunk) => {
      const line = chunk.toString().trim();
      if (line) job.logs.push(line);
    });

    child.stderr.on("data", (chunk) => {
      const line = chunk.toString().trim();
      if (line) job.logs.push(`[stderr] ${line}`);
    });

    child.on("close", (code) => {
      job.exitCode = code;
      job.status = code === 0 ? "completed" : "failed";
      job.finishedAt = new Date().toISOString();
      console.log(`[ingest] job ${jobId} finished — exit ${code}`);
    });

    child.on("error", (err) => {
      job.status = "failed";
      job.logs.push(`[error] ${err.message}`);
      job.finishedAt = new Date().toISOString();
    });

    res.status(202).json({
      ok: true,
      data: {
        jobId,
        status: job.status,
        message: "Ingestion started. Poll GET /ingest/status/:id for updates.",
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /ingest/status/:id — check job progress
function getIngestStatus(req, res, next) {
  try {
    const { id } = req.params;
    const job = jobs.get(id);

    if (!job) {
      const err = new Error("Ingestion job not found");
      err.status = 404;
      return next(err);
    }

    res.json({
      ok: true,
      data: {
        id: job.id,
        status: job.status,
        startedAt: job.startedAt,
        finishedAt: job.finishedAt,
        exitCode: job.exitCode,
        logs: job.logs,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { triggerIngest, getIngestStatus };
