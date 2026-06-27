"use client";

import styles from "./SourceFilter.module.css";

export default function SourceFilter({ sources, active, onChange }) {
  return (
    <div className={styles.wrapper}>
      <span className={styles.label}>Filter by source:</span>
      <div className={styles.chips}>
        <button
          className={`${styles.chip} ${!active ? styles.active : ""}`}
          onClick={() => onChange(null)}
          id="filter-all"
        >
          All Sources
        </button>
        {sources.map((s) => (
          <button
            key={s.name}
            className={`${styles.chip} ${active === s.name ? styles.active : ""}`}
            onClick={() => onChange(active === s.name ? null : s.name)}
            id={`filter-${s.name.toLowerCase().replace(/\s+/g, "-")}`}
          >
            {s.name}
            <span className={styles.count}>{s.article_count}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
