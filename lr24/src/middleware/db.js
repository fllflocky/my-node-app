'use strict';

const config = require('../config/env');
const { getDb } = require('../config/db');

function dbMiddleware() {
  return async (ctx, next) => {
    ctx.db = getDb();
    ctx.groupCode = config.group;
    await next();
  };
}

module.exports = dbMiddleware;
