'use strict';

const service = require('../services/students');

async function list(ctx) {
  ctx.body = await service.list(ctx.db, ctx.log, {
    limit: ctx.query.limit || 10,
    offset: ctx.query.offset || 0,
    group_name: ctx.query.group_name,
    course: ctx.query.course,
    grade_min: ctx.query.grade_min,
    grade_max: ctx.query.grade_max,
    sort: ctx.query.sort,
  });
}

async function getOne(ctx) {
  const row = await service.getById(ctx.db, ctx.log, ctx.params.id);
  if (!row) {
    ctx.status = 404;
    ctx.body = { error: { code: 'NOT_FOUND', message: 'Студент не найден' } };
    return;
  }
  ctx.body = row;
}

async function stats(ctx) {
  ctx.body = await service.stats(ctx.db, ctx.log);
}

async function search(ctx) {
  ctx.body = await service.search(ctx.db, ctx.log, ctx.query.q);
}

async function create(ctx) {
  const row = await service.create(ctx.db, ctx.log, ctx.request.body || {});
  ctx.status = 201;
  ctx.body = row;
}

async function update(ctx) {
  const row = await service.update(ctx.db, ctx.log, ctx.params.id, ctx.request.body || {});
  if (!row) {
    ctx.status = 404;
    ctx.body = { error: { code: 'NOT_FOUND', message: 'Студент не найден' } };
    return;
  }
  ctx.body = row;
}

async function remove(ctx) {
  const affected = await service.remove(ctx.db, ctx.log, ctx.params.id);
  if (!affected) {
    ctx.status = 404;
    ctx.body = { error: { code: 'NOT_FOUND', message: 'Студент не найден' } };
    return;
  }
  ctx.body = { deleted: affected };
}

async function batch(ctx) {
  ctx.body = await service.batchCreate(ctx.db, ctx.log, ctx.request.body);
}

module.exports = { list, getOne, stats, search, create, update, remove, batch };
