const { getDb } = require("../db");

// GET /timeline — paginated articles in reverse-chronological order
function getTimeline(req, res, next) {
  try {
    const db = getDb();

    const limit     = Math.min(parseInt(req.query.limit,  10) || 30, 200);
    const offset    = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const source    = req.query.source     || null;
    const clusterId = req.query.cluster_id || null;
    const from      = req.query.from       || null;
    const to        = req.query.to         || null;
    const q         = req.query.q          || null;

    const conditions = [];
    const params     = [];

    if (source) {
      conditions.push("a.source_name = ?");
      params.push(source);
    }
    if (clusterId) {
      conditions.push("a.cluster_id = ?");
      params.push(clusterId);
    }
    if (from) {
      conditions.push("a.published_at >= ?");
      params.push(from);
    }
    if (to) {
      conditions.push("a.published_at <= ?");
      params.push(to);
    }
    if (q) {
      conditions.push("(a.headline LIKE ? OR a.summary LIKE ?)");
      const wildcard = `%${q}%`;
      params.push(wildcard, wildcard);
    }

    const whereClause = conditions.length
      ? "WHERE " + conditions.join(" AND ")
      : "";

    const sql = `
      SELECT
        a.id, a.source_name, a.headline, a.summary, a.url,
        a.published_at, a.fetched_at, a.cluster_id,
        c.label AS cluster_label
      FROM articles a
      LEFT JOIN clusters c ON c.id = a.cluster_id
      ${whereClause}
      ORDER BY a.published_at DESC
      LIMIT ? OFFSET ?
    `;
    params.push(limit, offset);

    const articles = db.prepare(sql).all(...params);

    const countSql = `SELECT COUNT(*) AS total FROM articles a ${whereClause}`;
    const countParams = params.slice(0, -2);
    const totalRow = db.prepare(countSql).get(...countParams);

    res.json({
      ok: true,
      data: articles,
      meta: { limit, offset, total: totalRow.total },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getTimeline };
