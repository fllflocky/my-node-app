'use strict';

const service = require('../services/groups');

async function list(ctx) {
  ctx.body = await service.list(ctx.db, ctx.log);
}

async function create(ctx) {
  const row = await service.create(ctx.db, ctx.log, ctx.request.body || {});
  ctx.status = 201;
  ctx.body = row;
}

module.exports = { list, create };
