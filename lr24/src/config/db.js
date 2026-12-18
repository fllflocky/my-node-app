'use strict';

const { MongoClient } = require('mongodb');
const config = require('./env');

let client;
let db;

async function connect(uri = config.uri, dbName = config.dbName) {
  if (db) return db;
  client = new MongoClient(uri);
  await client.connect();
  db = client.db(dbName);
  return db;
}

function getDb() {
  if (!db) throw new Error('MongoDB не подключена');
  return db;
}

function getClient() {
  if (!client) throw new Error('MongoClient не инициализирован');
  return client;
}

async function close() {
  if (client) await client.close();
  client = undefined;
  db = undefined;
}

async function ensureIndexes(database = getDb()) {
  const users = database.collection('users');
  const existing = await users.indexes().catch((err) => {
    if (err.code === 26 || err.codeName === 'NamespaceNotFound') return [];
    throw err;
  });
  const names = new Set(existing.map((i) => i.name));

  const ensure = async (name, keys, options = {}) => {
    if (names.has(name)) return;
    await users.createIndex(keys, { name, ...options });
  };

  await ensure('email_1', { email: 1 }, { unique: true });
  await ensure('group_name_1', { group_name: 1 });
  await ensure('created_at_-1', { created_at: -1 });
  await ensure('user_text', { name: 'text', email: 'text' });
}

module.exports = { connect, getDb, getClient, close, ensureIndexes };
