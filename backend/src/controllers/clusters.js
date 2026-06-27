const { getDb } = require("../db");

// GET /clusters — list all clusters with article counts
async function listClusters(req, res, next) {
  try {
    const db = await getDb();
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const source = req.query.source || null;

    let clusterIds = [];
    if (source) {
      clusterIds = await db.collection("articles").distinct("cluster_id", {
        source_name: source,
        cluster_id: { $ne: null },
      });
    }

    const pipeline = [
      {
        $match: source
          ? { _id: { $in: clusterIds } }
          : {},
      },
      {
        $lookup: {
          from: "articles",
          localField: "_id",
          foreignField: "cluster_id",
          as: "articles",
        },
      },
      {
        $project: {
          _id: 1,
          label: 1,
          created_at: 1,
          updated_at: 1,
          article_count: { $size: "$articles" },
          earliest_article: { $min: "$articles.published_at" },
          latest_article: { $max: "$articles.published_at" },
          sources: {
            $filter: {
              input: { $setUnion: ["$articles.source_name"] },
              as: "source",
              cond: { $ne: ["$$source", null] },
            },
          },
        },
      },
      { $sort: { updated_at: -1 } },
      { $skip: offset },
      { $limit: limit },
    ];

    const clusters = await db.collection("clusters").aggregate(pipeline).toArray();

    const data = clusters.map((c) => ({
      id: c._id,
      label: c.label,
      created_at: c.created_at,
      updated_at: c.updated_at,
      article_count: c.article_count,
      earliest_article: c.earliest_article,
      latest_article: c.latest_article,
      sources: c.sources || [],
    }));

    const total = source
      ? clusterIds.length
      : await db.collection("clusters").countDocuments();

    res.json({
      ok: true,
      data,
      meta: { limit, offset, total },
    });
  } catch (err) {
    next(err);
  }
}

// GET /clusters/:id — single cluster with its articles
async function getCluster(req, res, next) {
  try {
    const db = await getDb();
    const { id } = req.params;

    const cluster = await db.collection("clusters").findOne(
      { _id: id },
      { projection: { _id: 1, label: 1, created_at: 1, updated_at: 1 } }
    );

    if (!cluster) {
      const err = new Error("Cluster not found");
      err.status = 404;
      return next(err);
    }

    const articles = await db
      .collection("articles")
      .find(
        { cluster_id: id },
        {
          projection: {
            _id: 1,
            source_name: 1,
            headline: 1,
            summary: 1,
            url: 1,
            published_at: 1,
            fetched_at: 1,
          },
        }
      )
      .sort({ published_at: -1 })
      .toArray();

    res.json({
      ok: true,
      data: {
        id: cluster._id,
        label: cluster.label,
        created_at: cluster.created_at,
        updated_at: cluster.updated_at,
        articles: articles.map((article) => ({
          id: article._id,
          ...article,
          _id: undefined,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { listClusters, getCluster };
