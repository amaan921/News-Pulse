const { Router } = require("express");
const { triggerIngest, getIngestStatus } = require("../controllers/ingest");

const router = Router();

router.post("/trigger", triggerIngest);
router.get("/status/:id", getIngestStatus);

module.exports = router;
