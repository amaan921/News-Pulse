const path = require("path");
const Database = require("better-sqlite3");

const DB_PATH = path.resolve(__dirname, "../../", process.env.DB_PATH || "../scraper/news_pulse.db");

let _db = null;

function getDb() {
  if (!_db) {
    _db = new Database(DB_PATH, { readonly: false });
    _db.pragma("journal_mode = WAL");
    _db.pragma("foreign_keys = ON");
    console.log(`[db] connected → ${DB_PATH}`);
  }
  return _db;
}

function closeDb() {
  if (_db) {
    _db.close();
    _db = null;
    console.log("[db] connection closed");
  }
}

module.exports = { getDb, closeDb };
