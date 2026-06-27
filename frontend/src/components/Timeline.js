"use client";

import { useMemo } from "react";
import styles from "./Timeline.module.css";

const COLORS = [
  { bg: "rgba(6, 182, 212, 0.15)", border: "#06b6d4", text: "#06b6d4" },
  { bg: "rgba(139, 92, 246, 0.15)", border: "#8b5cf6", text: "#8b5cf6" },
  { bg: "rgba(59, 130, 246, 0.15)", border: "#3b82f6", text: "#3b82f6" },
  { bg: "rgba(236, 72, 153, 0.15)", border: "#ec4899", text: "#ec4899" },
  { bg: "rgba(16, 185, 129, 0.15)", border: "#10b981", text: "#10b981" },
  { bg: "rgba(245, 158, 11, 0.15)", border: "#f59e0b", text: "#f59e0b" },
];

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export default function Timeline({ clusters, onSelectCluster, selectedId }) {
  const { timeRange, rows } = useMemo(() => {
    if (!clusters || clusters.length === 0) return { timeRange: null, rows: [] };

    const allTimes = clusters.flatMap((c) => [
      new Date(c.startTime).getTime(),
      new Date(c.endTime).getTime(),
    ]).filter(t => !isNaN(t));

    if (allTimes.length === 0) return { timeRange: null, rows: [] };

    const minTime = Math.min(...allTimes);
    const maxTime = Math.max(...allTimes);
    const padding = (maxTime - minTime) * 0.05 || 3600000;

    const range = {
      start: minTime - padding,
      end: maxTime + padding,
      span: (maxTime + padding) - (minTime - padding),
    };

    const sorted = [...clusters].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );

    // Simple row packing to avoid overlaps
    const rowEnds = [];
    const packed = sorted.map((cluster, idx) => {
      const startPx = ((new Date(cluster.startTime).getTime() - range.start) / range.span) * 100;
      const endPx = ((new Date(cluster.endTime).getTime() - range.start) / range.span) * 100;
      const widthPx = Math.max(endPx - startPx, 2);

      let row = 0;
      for (let r = 0; r < rowEnds.length; r++) {
        if (startPx >= rowEnds[r] + 1) {
          row = r;
          break;
        }
        row = r + 1;
      }
      rowEnds[row] = startPx + widthPx;

      return {
        ...cluster,
        left: startPx,
        width: widthPx,
        row,
        color: COLORS[idx % COLORS.length],
      };
    });

    return { timeRange: range, rows: packed };
  }, [clusters]);

  if (!timeRange || rows.length === 0) {
    return (
      <div className={styles.empty}>
        <p>No clusters found. Try refreshing the data.</p>
      </div>
    );
  }

  const maxRow = Math.max(...rows.map((r) => r.row));
  const totalHeight = (maxRow + 1) * 72;

  // Generate time axis labels
  const tickCount = 6;
  const ticks = Array.from({ length: tickCount }, (_, i) => {
    const t = timeRange.start + (timeRange.span * i) / (tickCount - 1);
    return { pos: (i / (tickCount - 1)) * 100, label: formatDate(new Date(t).toISOString()) };
  });

  return (
    <div className={styles.container}>
      <div className={styles.axis}>
        {ticks.map((tick, i) => (
          <span key={i} className={styles.tick} style={{ left: `${tick.pos}%` }}>
            {tick.label}
          </span>
        ))}
      </div>

      <div className={styles.track} style={{ height: totalHeight + 16 }}>
        {/* Grid lines */}
        {ticks.map((tick, i) => (
          <div
            key={i}
            className={styles.gridLine}
            style={{ left: `${tick.pos}%` }}
          />
        ))}

        {rows.map((cluster) => (
          <button
            key={cluster.id}
            className={`${styles.block} ${selectedId === cluster.id ? styles.selected : ""}`}
            style={{
              left: `${cluster.left}%`,
              width: `${Math.max(cluster.width, 6)}%`,
              top: cluster.row * 72 + 4,
              backgroundColor: cluster.color.bg,
              borderColor: cluster.color.border,
              opacity: 0.5 + cluster.intensity * 0.5,
            }}
            onClick={() => onSelectCluster(cluster.id)}
            id={`cluster-block-${cluster.id}`}
          >
            <span className={styles.blockLabel} style={{ color: cluster.color.text }}>
              {cluster.label}
            </span>
            <span className={styles.blockMeta}>
              {cluster.articleCount} articles · {formatTime(cluster.startTime)} – {formatTime(cluster.endTime)}
            </span>
            <div className={styles.sourceDots}>
              {cluster.sources.map((s) => (
                <span key={s} className={styles.sourceDot} title={s}>
                  {s.charAt(0)}
                </span>
              ))}
            </div>
          </button>
        ))}
      </div>

      <div className={styles.legend}>
        <span className={styles.legendLabel}>
          {clusters.length} clusters · Opacity = article intensity · Click to explore
        </span>
      </div>
    </div>
  );
}
