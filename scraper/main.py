# scraper/main.py
"""
News Pulse scraper — run this script to:
  1. Initialise (or update) the SQLite schema
  2. Pull articles from all RSS feeds
  3. Store new articles (skipping duplicates)
  4. Re-cluster all recent articles
  5. Save cluster assignments back to the DB

Usage:
    python main.py            # normal run
    python main.py --limit 100  # re-cluster only the most recent 100 articles
"""

import argparse
import sys
from db import init_db, save_articles, save_clusters, fetch_recent_articles
from ingest import fetch_all_articles
from cluster import cluster_articles


def run(limit: int = 500):
    print("=" * 50)
    print("News Pulse — scraper starting")
    print("=" * 50)

    init_db()

    new_articles = fetch_all_articles()

    inserted = save_articles(new_articles)
    print(f"\n[main] {inserted} new articles saved to DB")

    all_recent = fetch_recent_articles(limit=limit)
    print(f"[main] Clustering {len(all_recent)} total recent articles...")

    clusters, assignments = cluster_articles(all_recent)

    save_clusters(clusters, assignments)
    print(f"\n[main] Done. {len(clusters)} clusters saved.")
    print("=" * 50)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="News Pulse scraper")
    parser.add_argument(
        "--limit", type=int, default=500,
        help="Max articles to re-cluster (default: 500)"
    )
    args = parser.parse_args()
    run(limit=args.limit)