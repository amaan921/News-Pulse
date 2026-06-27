const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export async function fetchSources() {
  const res = await fetch(`${API_BASE}/sources`);
  const json = await res.json();
  return json.data || [];
}

export async function fetchTimeline(source) {
  const params = source ? `?source=${encodeURIComponent(source)}` : "";
  const res = await fetch(`${API_BASE}/timeline${params}`);
  const json = await res.json();
  return json.data || [];
}

export async function fetchCluster(id) {
  const res = await fetch(`${API_BASE}/clusters/${id}`);
  const json = await res.json();
  return json.data || null;
}

export async function triggerIngest() {
  const res = await fetch(`${API_BASE}/ingest/trigger`, { method: "POST" });
  const json = await res.json();
  return json.data;
}

export async function pollIngestStatus(jobId) {
  const res = await fetch(`${API_BASE}/ingest/status/${jobId}`);
  const json = await res.json();
  return json.data;
}
