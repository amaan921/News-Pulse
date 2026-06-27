const { Router } = require("express");
const { getDb } = require("../db");

const router = Router();

// GET /sources — unique source names for filter dropdowns
router.get("/", async (_req, res, next) => {
  try {
    const db = await getDb();

    const sources = await db.collection("articles").aggregate([
      {
        $group: {
          _id: "$source_name",
          article_count: { $sum: 1 },
          latest_article: { $max: "$published_at" },
        },
      },
      {
        $project: {
          _id: 0,
          name: "$_id",
          article_count: 1,
          latest_article: 1,
        },
      },
      { $sort: { name: 1 } },
    ]).toArray();

    res.json({ ok: true, data: sources });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
