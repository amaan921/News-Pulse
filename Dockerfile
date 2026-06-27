FROM node:20-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 python3-pip \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY backend/package.json backend/package-lock.json ./backend/
RUN cd backend && npm ci --omit=dev

COPY scraper/requirements.txt ./scraper/
RUN pip3 install --break-system-packages --no-cache-dir -r scraper/requirements.txt

COPY backend ./backend
COPY scraper ./scraper
COPY scripts/entrypoint.sh ./scripts/entrypoint.sh
RUN chmod +x ./scripts/entrypoint.sh

RUN mkdir -p /data

ENV PORT=4000
ENV NODE_ENV=production
ENV MONGO_URI=mongodb://127.0.0.1:27017
ENV MONGO_DB=news_pulse
ENV PYTHON_BIN=python3
ENV SCRAPER_SCRIPT=/app/scraper/main.py

EXPOSE 4000

WORKDIR /app/backend
ENTRYPOINT ["/app/scripts/entrypoint.sh"]
