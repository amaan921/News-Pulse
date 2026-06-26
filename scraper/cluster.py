import uuid
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

SIMILARITY_THRESHOLD = 0.25
MIN_CLUSTER_SIZE     = 2
MAX_FEATURES         = 5000
TOP_LABEL_TERMS      = 4


def build_text(article: dict) -> str:
    """Combine headline, summary and start of body into one text."""
    headline = article.get("headline", "") or ""
    summary  = article.get("summary",  "") or ""
    body     = (article.get("body",    "") or "")[:500]
    return f"{headline} {headline} {headline} {summary} {body}".lower()


def label_from_terms(terms: list[str]) -> str:
    """Create a short label from top terms."""
    return " / ".join(t.capitalize() for t in terms[:TOP_LABEL_TERMS])


def cluster_articles(articles: list[dict]) -> tuple[list[dict], dict[str, str]]:
    if not articles:
        return [], {}

    # Build corpus
    ids    = [a["id"] for a in articles]
    corpus = [build_text(a) for a in articles]

    print(f"[cluster] Vectorising {len(corpus)} articles...")

    vectorizer = TfidfVectorizer(
        max_features=MAX_FEATURES,
        min_df=2,
        max_df=0.85,
        stop_words="english",
        ngram_range=(1, 2),
    )

    try:
        tfidf_matrix = vectorizer.fit_transform(corpus)
    except ValueError as e:
        print(f"[cluster] Vectorisation failed: {e}. Putting all articles in one cluster.")
        fallback_id = str(uuid.uuid4())
        return (
            [{"id": fallback_id, "label": "Uncategorised"}],
            {aid: fallback_id for aid in ids},
        )

    feature_names = vectorizer.get_feature_names_out()

    # Compute pairwise cosine similarity
    sim_matrix = cosine_similarity(tfidf_matrix)

    assignments  = {}
    cluster_idxs = []

    for i in range(len(articles)):
        best_cluster = None
        best_score   = SIMILARITY_THRESHOLD   # minimum to qualify

        for c_idx, members in enumerate(cluster_idxs):
            # Compare against existing cluster members
            for m in members:
                score = sim_matrix[i, m]
                if score > best_score:
                    best_score   = score
                    best_cluster = c_idx

        if best_cluster is not None:
            cluster_idxs[best_cluster].append(i)
            assignments[i] = best_cluster
        else:
            new_idx = len(cluster_idxs)
            cluster_idxs.append([i])
            assignments[i] = new_idx

    clusters_out    = []
    article_assigns = {}

    for c_idx, members in enumerate(cluster_idxs):
        if len(members) < MIN_CLUSTER_SIZE:
            continue

        cluster_id = str(uuid.uuid4())

        # Label: average TF-IDF and pick top terms
        member_vectors  = tfidf_matrix[members].toarray()
        mean_scores     = member_vectors.mean(axis=0)
        top_term_idxs   = mean_scores.argsort()[-TOP_LABEL_TERMS:][::-1]
        top_terms       = [feature_names[i] for i in top_term_idxs]
        label           = label_from_terms(top_terms)

        clusters_out.append({"id": cluster_id, "label": label})

        for m in members:
            article_assigns[ids[m]] = cluster_id

    print(f"[cluster] {len(clusters_out)} clusters from {len(articles)} articles")
    print(f"          ({len(articles) - len(article_assigns)} singletons discarded)")

    return clusters_out, article_assigns