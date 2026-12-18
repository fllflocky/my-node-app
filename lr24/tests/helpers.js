'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test_access_secret';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test_refresh_secret';
process.env.GROUP_CODE = process.env.GROUP_CODE || 'ББМО-01-23';
process.env.PORT = '0';
process.env.RATE_LIMIT_MAX = '1000';

jest.setTimeout(120000);

const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { createApp } = require('../src/app');
const { connect, close, ensureIndexes } = require('../src/config/db');

let app;
let db;
let mongod;

async function setup() {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  process.env.MONGODB_URI = uri;
  process.env.DB_NAME = 'lr24_test';
  db = await connect(uri, 'lr24_test');
  await ensureIndexes(db);
  app = createApp();
  return { app, db };
}

async function teardown() {
  try {
    if (db) {
      for (const name of ['users']) {
        try { await db.collection(name).deleteMany({}); } catch (_) {}
      }
    }
  } catch (_) {}
  await close();
  if (mongod) await mongod.stop();
}

function agent() {
  return request(app.callback());
}

async function registerAndLogin(overrides = {}) {
  const payload = {
    name: 'Test User',
    email: `user_${Date.now()}_${Math.random().toString(16).slice(2)}@example.com`,
    password: 'secret123',
    group_name: 'ББМО-01-23',
    age: 20,
    course: 2,
    ...overrides,
  };
  const reg = await agent().post('/api/auth/register').send(payload);
  return { payload, reg, token: reg.body.accessToken, refreshToken: reg.body.refreshToken, userId: reg.body.data?.userId };
}

module.exports = { setup, teardown, agent, registerAndLogin };
