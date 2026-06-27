const { getDb } = require("../db");

// GET /clusters — list all clusters with article counts
function listClusters(req, res, next) {
  try {
    const db = getDb();
    const limit  = Math.min(parseInt(req.query.limit,  10) || 50, 200);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const source = req.query.source || null;

    let sql, params;

    if (source) {
      sql = `
        SELECT
          c.id, c.label, c.created_at, c.updated_at,
          COUNT(a.id) AS article_count,
          MIN(a.published_at) AS earliest_article,
          MAX(a.published_at) AS latest_article,
          GROUP_CONCAT(DISTINCT a.source_name) AS sources
        FROM clusters c
        JOIN articles a ON a.cluster_id = c.id
        WHERE c.id IN (
          SELECT DISTINCT cluster_id FROM articles
          WHERE source_name = ? AND cluster_id IS NOT NULL
        )
        GROUP BY c.id
        ORDER BY c.updated_at DESC
        LIMIT ? OFFSET ?
      `;
      params = [source, limit, offset];
    } else {
      sql = `
        SELECT
          c.id, c.label, c.created_at, c.updated_at,
          COUNT(a.id) AS article_count,
          MIN(a.published_at) AS earliest_article,
          MAX(a.published_at) AS latest_article,
          GROUP_CONCAT(DISTINCT a.source_name) AS sources
        FROM clusters c
        LEFT JOIN articles a ON a.cluster_id = c.id
        GROUP BY c.id
        ORDER BY c.updated_at DESC
        LIMIT ? OFFSET ?
      `;
      params = [limit, offset];
    }

    const clusters = db.prepare(sql).all(...params);

    const data = clusters.map((c) => ({
      ...c,
      sources: c.sources ? c.sources.split(",") : [],
    }));

    const totalRow = db.prepare("SELECT COUNT(*) AS total FROM clusters").get();

    res.json({
      ok: true,
      data,
      meta: { limit, offset, total: totalRow.total },
    });
  } catch (err) {
    next(err);
  }
}

// GET /clusters/:id — single cluster with its articles
function getCluster(req, res, next) {
  try {
    const db = getDb();
    const { id } = req.params;

    const cluster = db
      .prepare("SELECT id, label, created_at, updated_at FROM clusters WHERE id = ?")
      .get(id);

    if (!cluster) {
      const err = new Error("Cluster not found");
      err.status = 404;
      return next(err);
    }

    const articles = db
      .prepare(
        `SELECT id, source_name, headline, summary, url, published_at, fetched_at
         FROM articles WHERE cluster_id = ?
         ORDER BY published_at DESC`
      )
      .all(id);

    res.json({ ok: true, data: { ...cluster, articles } });
  } catch (err) {
    next(err);
  }
}

module.exports = { listClusters, getCluster };
