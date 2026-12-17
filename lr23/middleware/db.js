'use strict';

/**
 * Внедряем MongoDB-клиент и БД в ctx: ctx.mongoClient, ctx.db.
 */
function dbMiddleware(client, db) {
  return async (ctx, next) => {
    ctx.mongoClient = client;
    ctx.db = db;
    await next();
  };
}

module.exports = dbMiddleware;
