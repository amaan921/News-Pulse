#!/bin/sh
set -e

mkdir -p "$(dirname "$DB_PATH")"

python3 -c "
import sys, os
sys.path.insert(0, '/app/scraper')
os.environ.setdefault('DB_PATH', '/data/news_pulse.db')
from db import init_db
init_db()
"

exec node server.js
