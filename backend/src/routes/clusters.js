const { Router } = require("express");
const { listClusters, getCluster } = require("../controllers/clusters");

const router = Router();

router.get("/", listClusters);
router.get("/:id", getCluster);

module.exports = router;
