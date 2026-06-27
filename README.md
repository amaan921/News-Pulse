# News Pulse

A news timeline that clusters related stories from multiple RSS sources (BBC, NPR, Reuters) and visualizes them over time.

## Architecture

| Component | Tech | Role |
|-----------|------|------|
| **Frontend** | Next.js 16 | Timeline UI, source filter, cluster detail, manual refresh |
| **Backend API** | Express + Node 20 | REST API over MongoDB; spawns Python scraper on demand |
| **Scraper pipeline** | Python 3.9+ | RSS ingest, article extraction, TF-IDF clustering |
| **Database** | MongoDB Atlas / local MongoDB | Shared by backend and scraper |

## What runs where (production)

| Service | Platform | Why |
|---------|----------|-----|
| **Frontend** | [Vercel](https://vercel.com) | Native Next.js hosting, free tier, global CDN |
| **Backend + scraper + MongoDB** | [Render](https://render.com) or [Fly.io](https://fly.io) | Backend runs the Python scraper and connects to MongoDB Atlas or a managed MongoDB service |
| **Scheduled ingest** | GitHub Actions cron | Hits `POST /ingest/trigger` every 6 hours; no separate worker needed |

Environment variables are set on each platform's dashboard — **never committed to the repo**. See `.env.example` files in `frontend/` and `backend/`.

---

## Local development

```bash
# 1. Scraper (once)
cd scraper
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python main.py

# 2. Backend
cd backend
cp .env.example .env
npm install && npm run dev          # → http://localhost:4000

# 3. Frontend
cd frontend
npm install && npm run dev          # → http://localhost:3000
```

---

## Deployment guide

### Step 1 — Push to GitHub

Ensure the repo is on GitHub (this project: `https://github.com/amaan921/News-Pulse.git`).

### Step 2 — Prepare MongoDB

Use MongoDB Atlas (recommended) or any MongoDB instance reachable from Render/Vercel.

1. Create a MongoDB Atlas cluster.
2. Create a database user and allow network access from `0.0.0.0/0.0.0.0` for testing.
3. Copy the connection string and keep it for the deployment step.

### Step 3 — Deploy backend (Render, recommended)

1. Import the repo at [Render Blueprints](https://dashboard.render.com/blueprints) using [render.yaml](render.yaml).
2. In the Render service environment variables, set:
   - `MONGO_URI` = your MongoDB connection string
   - `MONGO_DB` = `news_pulse`
   - `INGEST_SECRET` = a random string
   - `FRONTEND_URL` = your Vercel frontend URL
3. Deploy the service and note the API URL.

### Step 4 — Deploy frontend (Vercel)

1. Go to [vercel.com/new](https://vercel.com/new) and import the GitHub repo.
2. Set **Root Directory** to `frontend`.
3. Add environment variable:
   - `NEXT_PUBLIC_API_URL` = your backend URL (e.g. `https://news-pulse-api.onrender.com`)
4. Deploy.

### Step 5 — Configure GitHub Actions cron

In GitHub → **Settings → Secrets and variables → Actions**, add:

| Secret | Value |
|--------|-------|
| `API_URL` | Backend URL (no trailing slash), e.g. `https://news-pulse-api.onrender.com` |
| `INGEST_SECRET` | Same value as `INGEST_SECRET` on Render |

Then run **Actions → Scheduled Ingest → Run workflow** once to populate MongoDB.

The workflow also runs automatically every 6 hours.

### Step 6 — Verify

- Open the Vercel frontend URL — timeline should load (may be empty until first ingest).
- Click **Refresh** in the UI to trigger ingest manually, or wait for the GitHub Action.
- Backend health: `GET https://your-api.onrender.com/health`

### Step 3 — Deploy frontend (Vercel)

1. Go to [vercel.com/new](https://vercel.com/new) and import the GitHub repo.
2. Set **Root Directory** to `frontend`.
3. Add environment variable:
   - `NEXT_PUBLIC_API_URL` = your backend URL (e.g. `https://news-pulse-api.fly.dev`)
4. Deploy.

### Step 4 — Configure GitHub Actions cron

In GitHub → **Settings → Secrets and variables → Actions**, add:

| Secret | Value |
|--------|-------|
| `API_URL` | Backend URL (no trailing slash), e.g. `https://news-pulse-api.fly.dev` |
| `INGEST_SECRET` | Same value as `INGEST_SECRET` on Fly.io/Render |

Then run **Actions → Scheduled Ingest → Run workflow** once to populate the database.

The workflow also runs automatically every 6 hours.

### Step 5 — Verify

- Open the Vercel frontend URL — timeline should load (may be empty until first ingest).
- Click **Refresh** in the UI to trigger ingest manually, or wait for the GitHub Action.
- Backend health: `GET https://your-api.fly.dev/health`

---

## Environment variables

### Frontend (Vercel)

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Backend API base URL |

### Backend (Fly.io / Render)

| Variable | Default (Docker) | Description |
|----------|------------------|-------------|
| `PORT` | `4000` | HTTP port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017` | MongoDB connection string |
| `MONGO_DB` | `news_pulse` | MongoDB database name |
| `PYTHON_BIN` | `python3` | Python interpreter |
| `SCRAPER_SCRIPT` | `/app/scraper/main.py` | Scraper entry point |
| `FRONTEND_URL` | — | Vercel URL for CORS (comma-separated if multiple) |
| `INGEST_SECRET` | — | Bearer token required for `POST /ingest/trigger` when set |
| `NODE_ENV` | `production` | Enables production logging |

---

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/timeline` | Timeline clusters (`?source=`) |
| GET | `/sources` | Available news sources |
| GET | `/clusters/:id` | Cluster detail with articles |
| POST | `/ingest/trigger` | Start scraper from the UI |
| POST | `/ingest/cron` | Scheduled ingest (requires `Authorization: Bearer <INGEST_SECRET>`) |
| GET | `/ingest/status/:id` | Poll ingest job status |
