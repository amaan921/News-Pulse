"use client";

import styles from "./Header.module.css";

export default function Header({ onRefresh, isRefreshing, lastUpdated }) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <div className={styles.logo}>
            <span className={styles.logoPulse}></span>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="url(#grad)" strokeWidth="2" />
              <circle cx="12" cy="12" r="4" fill="url(#grad)" />
              <defs>
                <linearGradient id="grad" x1="0" y1="0" x2="24" y2="24">
                  <stop stopColor="#06b6d4" />
                  <stop offset="1" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div>
            <h1 className={styles.title}>News Pulse</h1>
            <p className={styles.subtitle}>Topic-Clustered News Timeline</p>
          </div>
        </div>

        <div className={styles.actions}>
          {lastUpdated && (
            <span className={styles.timestamp}>
              Updated {lastUpdated}
            </span>
          )}
          <button
            className={styles.refreshBtn}
            onClick={onRefresh}
            disabled={isRefreshing}
            id="refresh-data-btn"
          >
            <svg
              className={`${styles.refreshIcon} ${isRefreshing ? styles.spinning : ""}`}
              width="16" height="16" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2"
            >
              <path d="M21 2v6h-6M3 22v-6h6M21 13A9 9 0 0 1 6.66 19.5M3 11A9 9 0 0 1 17.34 4.5" />
            </svg>
            {isRefreshing ? "Refreshing..." : "Refresh Data"}
          </button>
        </div>
      </div>
    </header>
  );
}
