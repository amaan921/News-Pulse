# scraper/db.py
import os
from datetime import datetime, timezone
from dotenv import load_dotenv
from pymongo import MongoClient, ASCENDING, DESCENDING
from pymongo.errors import DuplicateKeyError

load_dotenv()

MONGO_URI = os.environ.get("MONGO_URI", "mongodb://localhost:27017")
MONGO_DB  = os.environ.get("MONGO_DB",  "news_pulse")

_client = None
_db     = None


def get_db():
    """Return the database handle. Reuses the connection across calls."""
    global _client, _db
    if _db is None:
        _client = MongoClient(MONGO_URI)
        _db     = _client[MONGO_DB]
    return _db


def init_db():
    """
    Create collections and indexes if they don't exist yet.
    Safe to call on every run — MongoDB ignores already-existing indexes.
    """
    db = get_db()

    # articles collection
    db.articles.create_index("url",          unique=True)   # dedup guard
    db.articles.create_index("cluster_id")                  # fast cluster lookup
    db.articles.create_index("published_at", DESCENDING)    # timeline queries
    db.articles.create_index("source_name")                 # filter by source

    # clusters collection
    db.clusters.create_index("updated_at",   DESCENDING)

    print(f"[db] MongoDB ready — {MONGO_DB} @ {MONGO_URI[:40]}...")


def article_exists(url: str) -> bool:
    """Check whether a URL is already stored."""
    db = get_db()
    return db.articles.find_one({"url": url}, {"_id": 1}) is not None


def save_articles(articles: list[dict]) -> int:
    """
    Bulk-insert new articles. Skips duplicates by URL.
    Returns the number of documents actually inserted.
    """
    if not articles:
        return 0

    db = get_db()
    inserted = 0

    for article in articles:
        doc = {
            "_id":          article["id"],          # use our SHA1 id as Mongo _id
            "source_name":  article["source_name"],
            "headline":     article["headline"],
            "summary":      article.get("summary"),
            "body":         article.get("body"),
            "url":          article["url"],
            "published_at": article.get("published_at"),
            "fetched_at":   datetime.now(timezone.utc).isoformat(),
            "cluster_id":   None,
        }
        try:
            db.articles.insert_one(doc)
            inserted += 1
        except DuplicateKeyError:
            pass   # already stored — skip silently

    return inserted


def save_clusters(clusters: list[dict], article_assignments: dict[str, str]):
    """
    Upsert cluster documents and stamp each article with its cluster_id.

    clusters            — list of {id, label}
    article_assignments — {article_id: cluster_id}
    """
    if not clusters:
        return

    db  = get_db()
    now = datetime.now(timezone.utc).isoformat()

    # Upsert each cluster
    for cluster in clusters:
        db.clusters.update_one(
            {"_id": cluster["id"]},
            {"$set": {
                "_id":        cluster["id"],
                "label":      cluster["label"],
                "updated_at": now,
            },
             "$setOnInsert": {"created_at": now}},
            upsert=True,
        )

    # Stamp articles with their cluster_id in bulk
    # Group by cluster_id so we do one updateMany per cluster (faster than one per article)
    from collections import defaultdict
    by_cluster = defaultdict(list)
    for article_id, cluster_id in article_assignments.items():
        by_cluster[cluster_id].append(article_id)

    for cluster_id, article_ids in by_cluster.items():
        db.articles.update_many(
            {"_id": {"$in": article_ids}},
            {"$set": {"cluster_id": cluster_id}},
        )


def fetch_recent_articles(limit: int = 500) -> list[dict]:
    """Pull the most recently fetched articles for re-clustering."""
    db   = get_db()
    docs = db.articles.find(
        {},
        {"_id": 1, "headline": 1, "summary": 1, "body": 1,
         "source_name": 1, "published_at": 1}
    ).sort("fetched_at", DESCENDING).limit(limit)

    # Rename _id → id to match the rest of the codebase
    result = []
    for doc in docs:
        doc["id"] = str(doc.pop("_id"))
        result.append(doc)
    return result