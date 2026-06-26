# scraper/db.py
import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "news_pulse.db")


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db():
    """Ensure DB tables exist."""
    conn = get_connection()
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS sources (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            name       TEXT NOT NULL,
            url        TEXT NOT NULL UNIQUE,
            created_at TEXT DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS articles (
            id           TEXT PRIMARY KEY,
            source_name  TEXT NOT NULL,
            headline     TEXT NOT NULL,
            summary      TEXT,
            body         TEXT,
            url          TEXT NOT NULL UNIQUE,
            published_at TEXT,
            fetched_at   TEXT DEFAULT (datetime('now')),
            cluster_id   TEXT REFERENCES clusters(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS clusters (
            id         TEXT PRIMARY KEY,
            label      TEXT NOT NULL,
            created_at TEXT DEFAULT (datetime('now')),
            updated_at TEXT DEFAULT (datetime('now'))
        );

        CREATE INDEX IF NOT EXISTS idx_articles_cluster
            ON articles(cluster_id);

        CREATE INDEX IF NOT EXISTS idx_articles_published
            ON articles(published_at);

        CREATE INDEX IF NOT EXISTS idx_articles_source
            ON articles(source_name);
    """)
    conn.commit()
    conn.close()
    print(f"[db] schema ready at {DB_PATH}")


def article_exists(url: str) -> bool:
    """Check whether a URL is already in the DB."""
    conn = get_connection()
    row = conn.execute("SELECT 1 FROM articles WHERE url = ?", (url,)).fetchone()
    conn.close()
    return row is not None


def save_articles(articles: list[dict]):
    """Bulk-insert articles; duplicates are ignored."""
    conn = get_connection()
    conn.executemany("""
        INSERT OR IGNORE INTO articles
            (id, source_name, headline, summary, body, url, published_at)
        VALUES
            (:id, :source_name, :headline, :summary, :body, :url, :published_at)
    """, articles)
    conn.commit()
    inserted = conn.total_changes
    conn.close()
    return inserted


def save_clusters(clusters: list[dict], article_assignments: dict[str, str]):
    
    conn = get_connection()

    conn.executemany("""
        INSERT INTO clusters (id, label, updated_at)
        VALUES (:id, :label, datetime('now'))
        ON CONFLICT(id) DO UPDATE SET
            label      = excluded.label,
            updated_at = datetime('now')
    """, clusters)

    # Assign cluster_id to each article
    conn.executemany(
        "UPDATE articles SET cluster_id = ? WHERE id = ?",
        [(cid, aid) for aid, cid in article_assignments.items()]
    )

    conn.commit()
    conn.close()


def fetch_recent_articles(limit: int = 500) -> list[dict]:
    """Pull recent articles for re-clustering. Returns list of dicts."""
    conn = get_connection()
    rows = conn.execute("""
        SELECT id, headline, summary, body, source_name, published_at
        FROM articles
        ORDER BY fetched_at DESC
        LIMIT ?
    """, (limit,)).fetchall()
    conn.close()
    return [dict(r) for r in rows]