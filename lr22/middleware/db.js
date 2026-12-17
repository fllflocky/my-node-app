'use strict';

const config = require('../config/env');
const metrics = require('../services/metrics');

function stamp() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

function logSql(sql, ms, err) {
  const short = String(sql).replace(/\s+/g, ' ').slice(0, 160);
  console.log(`[${stamp()}] [${config.group}] ${short} (${ms}ms)`);
  if (err) console.log(`[${stamp()}] [${config.group}] SQL ERROR: ${err.code || err.message}`);
}

async function wrapQuery(fn, sql, params) {
  const started = Date.now();
  try {
    const result = await fn(sql, params);
    const ms = Date.now() - started;
    metrics.record(ms, false);
    logSql(sql, ms);
    return result;
  } catch (err) {
    const ms = Date.now() - started;
    metrics.record(ms, true);
    logSql(sql, ms, err);
    throw err;
  }
}

/**
 * Внедряет пул в ctx.db. Все контроллеры/сервисы работают только с ctx.db.
 */
function dbMiddleware(pool) {
  return async (ctx, next) => {
    ctx.db = {
      query: (sql, params) => wrapQuery((s, p) => pool.query(s, p), sql, params),
      getConnection: async () => {
        const connection = await pool.getConnection();
        return {
          query: (sql, params) => wrapQuery((s, p) => connection.query(s, p), sql, params),
          beginTransaction: () => connection.beginTransaction(),
          commit: () => connection.commit(),
          rollback: () => connection.rollback(),
          release: () => connection.release(),
        };
      },
    };
    await next();
  };
}

module.exports = dbMiddleware;
