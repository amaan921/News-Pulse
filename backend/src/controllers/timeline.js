const { getDb } = require("../db");

// GET /timeline — clusters formatted for charting (start/end time, size, intensity)
async function getTimeline(req, res, next) {
  try {
    const db = await getDb();
    const source = req.query.source || null;

    const match = { cluster_id: { $ne: null } };
    if (source) {
      match.source_name = source;
    }

    const clusters = await db.collection("articles").aggregate([
      { $match: match },
      {
        $group: {
          _id: "$cluster_id",
          article_count: { $sum: 1 },
          start_time: { $min: "$published_at" },
          end_time: { $max: "$published_at" },
          sources: { $addToSet: "$source_name" },
        },
      },
      { $match: { article_count: { $gte: 2 } } },
      {
        $lookup: {
          from: "clusters",
          localField: "_id",
          foreignField: "_id",
          as: "cluster",
        },
      },
      { $unwind: "$cluster" },
      {
        $project: {
          _id: 0,
          id: "$_id",
          label: "$cluster.label",
          articleCount: "$article_count",
          startTime: "$start_time",
          endTime: "$end_time",
          sources: 1,
        },
      },
      { $sort: { startTime: -1 } },
    ]).toArray();

    const maxCount = Math.max(...clusters.map((c) => c.articleCount), 1);

    const data = clusters.map((c) => ({
      id: c.id,
      label: c.label,
      articleCount: c.articleCount,
      startTime: c.startTime,
      endTime: c.endTime,
      sources: c.sources || [],
      intensity: +(c.articleCount / maxCount).toFixed(2),
    }));

    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = { getTimeline };
