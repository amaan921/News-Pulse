
from ast import Try
import hashlib
import feedparser
import trafilatura
import requests
from datetime import datetime
from dateutil import parser as dateparser
from typing import Optional

# A few feeds we pull from for now
FEEDS = [
    {"name": "BBC News",   "url": "https://feeds.bbci.co.uk/news/rss.xml"},
    {"name": "NPR",        "url": "https://feeds.npr.org/1001/rss.xml"},
    {"name": "Reuters",    "url": "https://feeds.reuters.com/reuters/topNews"},
]

HEADERS = {"User-Agent": "NewsPulse/1.0 (RSS reader; learning project)"}



def make_article_id(url: str) -> str:
    return hashlib.sha1(url.encode()).hexdigest()[:16]


def parse_date(entry) -> Optional[str]:
    raw = (
        getattr(entry, "published", None)
        or getattr(entry, "updated", None)
        or getattr(entry, "dc_date", None)
    )
    if not raw:
        return None
    try:
        return dateparser.parse(raw).isoformat()
    except Exception:
        return None


def extract_summary(entry) -> str:
    """
    Feeds vary: some use <description>, some <content:encoded>, some <summary>.
    feedparser normalises most of these but not all — check multiple attributes.
    """
    for attr in ("summary", "description", "content"):
        val = getattr(entry, attr, None)
        if val:
            if isinstance(val, list):
                val = val[0].get("value", "")
            import re
            return re.sub(r"<[^>]+>", "", val).strip()[:1000]
    return ""


def fetch_body(url: str) -> Optional[str]:
    """
    Download the article page and extract main body text with trafilatura.
    Returns None (not an exception) if the page fails or blocks us.
    """
    try:
        resp = requests.get(url, timeout=10, headers=HEADERS)
        resp.raise_for_status()
        text = trafilatura.extract(
            resp.text,
            include_comments=False,
            include_tables=False,
            no_fallback=False,
        )
        return text
    except Exception as e:
        print(f"  [body] failed for {url[:60]}... — {type(e).__name__}: {e}")
        return None


# ── Main ingestion function ───────────────────────────────────────────────────

def fetch_all_articles() -> list[dict]:
    """Fetch and normalise articles from configured feeds."""
    all_articles = []

    for feed_meta in FEEDS:
        source_name = feed_meta["name"]
        feed_url    = feed_meta["url"]
        print(f"\n[ingest] Fetching {source_name}...")

        parsed = feedparser.parse(feed_url)
        entries = parsed.get("entries", [])
        print(f"  {len(entries)} entries found")

        for entry in entries:
            url = getattr(entry, "link", None)
            if not url:
                continue

            article_id = make_article_id(url)
            headline   = getattr(entry, "title", "").strip()
            summary    = extract_summary(entry)
            published  = parse_date(entry)

            print(f"  → {headline[:60]}...")
            body = fetch_body(url)

            all_articles.append({
                "id":          article_id,
                "source_name": source_name,
                "headline":    headline,
                "summary":     summary,
                "body":        body,
                "url":         url,
                "published_at": published,
            })

    print(f"\n[ingest] Total articles fetched: {len(all_articles)}")
    return all_articles