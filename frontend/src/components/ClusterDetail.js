"use client";

import { useEffect, useState } from "react";
import { fetchCluster } from "@/lib/api";
import styles from "./ClusterDetail.module.css";

function timeAgo(iso) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const SOURCE_COLORS = {
  "BBC News": "#ec4899",
  "NPR": "#8b5cf6",
  "Reuters": "#06b6d4",
  "The Guardian": "#10b981",
  "Al Jazeera": "#f59e0b",
};

function getSourceColor(name) {
  return SOURCE_COLORS[name] || "#3b82f6";
}

export default function ClusterDetail({ clusterId, onClose }) {
  const [cluster, setCluster] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!clusterId) return;
    setLoading(true);
    fetchCluster(clusterId)
      .then(setCluster)
      .catch(() => setCluster(null))
      .finally(() => setLoading(false));
  }, [clusterId]);

  if (!clusterId) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.panel} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>
              {loading ? "Loading..." : cluster?.label || "Unknown Cluster"}
            </h2>
            {cluster && (
              <p className={styles.meta}>
                {cluster.articles?.length || 0} articles ·{" "}
                {new Date(cluster.created_at).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
            )}
          </div>
          <button className={styles.closeBtn} onClick={onClose} id="close-detail-btn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className={styles.articles}>
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className={styles.skeleton} />
            ))
          ) : cluster?.articles?.length > 0 ? (
            cluster.articles.map((article, i) => (
              <a
                key={article.id}
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.article}
                style={{ animationDelay: `${i * 50}ms` }}
                id={`article-${article.id}`}
              >
                <div className={styles.articleTop}>
                  <span
                    className={styles.sourceBadge}
                    style={{ color: getSourceColor(article.source_name), borderColor: getSourceColor(article.source_name) }}
                  >
                    {article.source_name}
                  </span>
                  <span className={styles.articleTime}>{timeAgo(article.published_at)}</span>
                </div>
                <h3 className={styles.articleTitle}>{article.headline}</h3>
                {article.summary && (
                  <p className={styles.articleSummary}>{article.summary}</p>
                )}
                <span className={styles.readLink}>Read original →</span>
              </a>
            ))
          ) : (
            <p className={styles.noArticles}>No articles in this cluster.</p>
          )}
        </div>
      </div>
    </div>
  );
}
