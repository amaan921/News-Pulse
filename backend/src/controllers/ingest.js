const { spawn } = require("child_process");
const path = require("path");
const { v4: uuidv4 } = require("uuid");

// In-memory job tracker
const jobs = new Map();

function resolvePath(envValue, defaultRelative) {
  const value = envValue || defaultRelative;
  return path.isAbsolute(value)
    ? value
    : path.resolve(__dirname, "../../../", value);
}

function startIngestJob() {
  const pythonBin     = resolvePath(process.env.PYTHON_BIN, "scraper/venv/bin/python");
  const scraperScript = resolvePath(process.env.SCRAPER_SCRIPT, "scraper/main.py");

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
    cwd: path.resolve(__dirname, "../../../", "scraper"),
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

  return jobId;
}

// POST /ingest/trigger — spawn the Python scraper and return a job ID (UI)
function triggerIngest(req, res, next) {
  try {
    const jobId = startIngestJob();

    res.status(202).json({
      ok: true,
      data: {
        jobId,
        status: "running",
        message: "Ingestion started. Poll GET /ingest/status/:id for updates.",
      },
    });
  } catch (err) {
    next(err);
  }
}

// POST /ingest/cron — authenticated trigger for GitHub Actions / schedulers
function cronIngest(req, res, next) {
  try {
    const secret = process.env.INGEST_SECRET;
    if (!secret) {
      const err = new Error("INGEST_SECRET is not configured");
      err.status = 503;
      return next(err);
    }

    const auth = req.headers.authorization || "";
    if (auth !== `Bearer ${secret}`) {
      const err = new Error("Unauthorized");
      err.status = 401;
      return next(err);
    }

    const jobId = startIngestJob();

    res.status(202).json({
      ok: true,
      data: {
        jobId,
        status: "running",
        message: "Scheduled ingestion started.",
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

module.exports = { triggerIngest, cronIngest, getIngestStatus };
