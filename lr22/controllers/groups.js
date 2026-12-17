'use strict';

const service = require('../services/groups');

async function list(ctx) {
  ctx.body = await service.list(ctx.db);
}

async function create(ctx) {
  const row = await service.create(ctx.db, ctx.request.body || {});
  ctx.status = 201;
  ctx.body = row;
}

async function studentsByGroup(ctx) {
  const result = await service.studentsByGroup(ctx.db, ctx.params.id);
  if (!result) {
    ctx.status = 404;
    ctx.body = { error: { code: 'NOT_FOUND', message: 'Группа не найдена' } };
    return;
  }
  ctx.body = result;
}

module.exports = { list, create, studentsByGroup };
