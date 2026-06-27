const { Router } = require("express");
const { triggerIngest, cronIngest, getIngestStatus } = require("../controllers/ingest");

const router = Router();

router.post("/trigger", triggerIngest);
router.post("/cron", cronIngest);
router.get("/status/:id", getIngestStatus);

module.exports = router;
