const { Router } = require("express");
const { getDb } = require("../db");

const router = Router();

// GET /sources — unique source names for filter dropdowns
router.get("/", (_req, res, next) => {
  try {
    const db = getDb();

    const sources = db
      .prepare(
        `SELECT
           source_name AS name,
           COUNT(*) AS article_count,
           MAX(published_at) AS latest_article
         FROM articles
         GROUP BY source_name
         ORDER BY source_name ASC`
      )
      .all();

    res.json({ ok: true, data: sources });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
