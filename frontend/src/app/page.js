"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Header from "@/components/Header";
import SourceFilter from "@/components/SourceFilter";
import Timeline from "@/components/Timeline";
import ClusterDetail from "@/components/ClusterDetail";
import { fetchSources, fetchTimeline, triggerIngest, pollIngestStatus } from "@/lib/api";
import styles from "./page.module.css";

const AUTO_REFRESH_INTERVAL = 60000;

export default function Home() {
  const [sources, setSources] = useState([]);
  const [clusters, setClusters] = useState([]);
  const [activeSource, setActiveSource] = useState(null);
  const [selectedCluster, setSelectedCluster] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [stats, setStats] = useState({ clusters: 0, articles: 0 });
  const autoRefreshRef = useRef(null);

  const loadData = useCallback(async (source) => {
    try {
      const [srcData, timelineData] = await Promise.all([
        fetchSources(),
        fetchTimeline(source),
      ]);
      setSources(srcData);
      setClusters(timelineData);
      setStats({
        clusters: timelineData.length,
        articles: timelineData.reduce((sum, c) => sum + c.articleCount, 0),
      });
      setLastUpdated(
        new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
      );
    } catch (err) {
      console.error("Failed to load data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(activeSource);
  }, [activeSource, loadData]);

  // Auto-refresh
  useEffect(() => {
    autoRefreshRef.current = setInterval(() => {
      loadData(activeSource);
    }, AUTO_REFRESH_INTERVAL);
    return () => clearInterval(autoRefreshRef.current);
  }, [activeSource, loadData]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const job = await triggerIngest();
      if (!job?.jobId) throw new Error("No job ID returned");

      // Poll until complete
      let attempts = 0;
      while (attempts < 60) {
        await new Promise((r) => setTimeout(r, 2000));
        const status = await pollIngestStatus(job.jobId);
        if (status.status === "completed" || status.status === "failed") break;
        attempts++;
      }

      await loadData(activeSource);
    } catch (err) {
      console.error("Refresh failed:", err);
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className={styles.app}>
      <Header
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        lastUpdated={lastUpdated}
      />

      <main className={styles.main}>
        {/* Stats bar */}
        <div className={styles.statsBar}>
          <div className={styles.stat}>
            <span className={styles.statValue}>{stats.clusters}</span>
            <span className={styles.statLabel}>Topic Clusters</span>
          </div>
          <div className={styles.statDivider} />
          <div className={styles.stat}>
            <span className={styles.statValue}>{stats.articles}</span>
            <span className={styles.statLabel}>Articles</span>
          </div>
          <div className={styles.statDivider} />
          <div className={styles.stat}>
            <span className={styles.statValue}>{sources.length}</span>
            <span className={styles.statLabel}>Sources</span>
          </div>
        </div>

        {/* Source filter */}
        <section className={styles.section}>
          <SourceFilter
            sources={sources}
            active={activeSource}
            onChange={setActiveSource}
          />
        </section>

        {/* Timeline */}
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Topic Timeline</h2>
            <p className={styles.sectionDesc}>
              Each block represents a news topic cluster. Width = time span, opacity = intensity.
            </p>
          </div>

          {loading ? (
            <div className={styles.loadingContainer}>
              <div className={styles.spinner} />
              <p>Loading timeline...</p>
            </div>
          ) : (
            <div className={styles.timelineWrap}>
              <Timeline
                clusters={clusters}
                onSelectCluster={setSelectedCluster}
                selectedId={selectedCluster}
              />
            </div>
          )}
        </section>

        {/* Cluster list below timeline */}
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>All Clusters</h2>
          </div>
          <div className={styles.clusterGrid}>
            {clusters.map((cluster, i) => (
              <button
                key={cluster.id}
                className={`${styles.clusterCard} ${selectedCluster === cluster.id ? styles.cardSelected : ""}`}
                onClick={() => setSelectedCluster(cluster.id)}
                style={{ animationDelay: `${i * 30}ms` }}
                id={`cluster-card-${cluster.id}`}
              >
                <div className={styles.cardTop}>
                  <span className={styles.cardCount}>{cluster.articleCount}</span>
                  <span className={styles.cardBadge}>
                    {cluster.sources.join(" · ")}
                  </span>
                </div>
                <h3 className={styles.cardLabel}>{cluster.label}</h3>
                <p className={styles.cardTime}>
                  {new Date(cluster.startTime).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  {" – "}
                  {new Date(cluster.endTime).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </p>
                <div className={styles.intensityBar}>
                  <div
                    className={styles.intensityFill}
                    style={{ width: `${cluster.intensity * 100}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>

      <ClusterDetail
        clusterId={selectedCluster}
        onClose={() => setSelectedCluster(null)}
      />
    </div>
  );
}
