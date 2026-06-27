const test = require('node:test');
const assert = require('node:assert/strict');

const { resolveMongoConfig } = require('../src/db');

test('resolveMongoConfig prefers explicit MongoDB env vars and falls back to defaults', () => {
  const originalUri = process.env.MONGO_URI;
  const originalDb = process.env.MONGO_DB;
  const originalMongoUri = process.env.MONGODB_URI;

  delete process.env.MONGO_URI;
  delete process.env.MONGO_DB;
  delete process.env.MONGODB_URI;

  try {
    assert.deepEqual(resolveMongoConfig(), {
      uri: 'mongodb://127.0.0.1:27017',
      dbName: 'news_pulse',
    });
  } finally {
    if (originalUri === undefined) delete process.env.MONGO_URI; else process.env.MONGO_URI = originalUri;
    if (originalDb === undefined) delete process.env.MONGO_DB; else process.env.MONGO_DB = originalDb;
    if (originalMongoUri === undefined) delete process.env.MONGODB_URI; else process.env.MONGODB_URI = originalMongoUri;
  }
});

test('resolveMongoConfig uses the first available URI variable', () => {
  process.env.MONGODB_URI = 'mongodb+srv://example.mongodb.net';
  process.env.MONGO_DB = 'custom_db';

  try {
    assert.deepEqual(resolveMongoConfig(), {
      uri: 'mongodb+srv://example.mongodb.net',
      dbName: 'custom_db',
    });
  } finally {
    delete process.env.MONGODB_URI;
    delete process.env.MONGO_DB;
  }
});
