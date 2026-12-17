'use strict';

const config = require('../config/env');
const metrics = require('../services/metrics');

function stamp() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

function createLogger() {
  return (operation, ms, err) => {
    metrics.record(ms || 0, Boolean(err));
    console.log(`[${stamp()}] [${config.group}] ${operation} (${ms || 0}ms)`);
    if (err) {
      console.log(`[${stamp()}] [${config.group}] ERROR: ${err.code || err.name} — ${err.message.split('\n')[0]}`);
    }
  };
}

function loggerMiddleware() {
  return async (ctx, next) => {
    ctx.log = createLogger();
    await next();
  };
}

module.exports = { createLogger, loggerMiddleware };
