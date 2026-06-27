const { Router } = require("express");
const { getTimeline } = require("../controllers/timeline");

const router = Router();

router.get("/", getTimeline);

module.exports = router;
