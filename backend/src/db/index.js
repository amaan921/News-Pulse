const { MongoClient } = require("mongodb");

function resolveMongoConfig() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI || "mongodb://127.0.0.1:27017";
  const dbName = process.env.MONGO_DB || "news_pulse";
  return { uri, dbName };
}

let _client = null;
let _db = null;

async function getDb() {
  if (!_db) {
    const { uri, dbName } = resolveMongoConfig();
    _client = new MongoClient(uri);
    await _client.connect();
    _db = _client.db(dbName);
    console.log(`[db] connected → ${dbName} @ ${uri}`);
  }
  return _db;
}

async function closeDb() {
  if (_client) {
    await _client.close();
    _client = null;
    _db = null;
    console.log("[db] connection closed");
  }
}

module.exports = { resolveMongoConfig, getDb, closeDb };
