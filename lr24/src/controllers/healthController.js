'use strict';

const { getDb } = require('../config/db');

const startedAt = Date.now();

async function health(ctx) {
  let dbStatus = 'disconnected';
  try {
    await getDb().command({ ping: 1 });
    dbStatus = 'connected';
  } catch (_) {
    dbStatus = 'error';
  }
  const ok = dbStatus === 'connected';
  ctx.status = ok ? 200 : 503;
  ctx.body = { status: ok ? 'ok' : 'degraded', uptime: Math.floor((Date.now() - startedAt) / 1000), db: dbStatus };
}

async function ready(ctx) {
  try {
    await getDb().command({ ping: 1 });
    ctx.body = { ready: true };
  } catch (err) {
    ctx.status = 503;
    ctx.body = { ready: false, error: err.message };
  }
}

module.exports = { health, ready };
