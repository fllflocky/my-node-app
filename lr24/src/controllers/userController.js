'use strict';

const userService = require('../services/userService');
const asyncHandler = require('../utils/asyncHandler');
const { NotFoundError } = require('../utils/errors');

function getQuery(ctx) {
  return ctx.state.query || ctx.query;
}

const listUsers = asyncHandler(async (ctx) => {
  const result = await userService.listUsers(ctx.db, getQuery(ctx));
  ctx.body = { data: result.data, pagination: result.pagination };
});

const getUser = asyncHandler(async (ctx) => {
  const user = await userService.getUser(ctx.db, ctx.params.id);
  ctx.body = { data: user };
});

const createUser = asyncHandler(async (ctx) => {
  const user = await userService.createUser(ctx.db, ctx.request.body);
  ctx.status = 201;
  ctx.body = { data: user };
  // WS notification
  ctx.app.emit('user:changed', { type: 'created', user });
});

const updateUser = asyncHandler(async (ctx) => {
  const user = await userService.updateUser(ctx.db, ctx.params.id, ctx.request.body);
  ctx.body = { data: user };
  ctx.app.emit('user:changed', { type: 'updated', user });
});

const deleteUser = asyncHandler(async (ctx) => {
  const user = await userService.deleteUser(ctx.db, ctx.params.id);
  ctx.body = { data: user };
  ctx.app.emit('user:changed', { type: 'deleted', user });
});

const searchUsers = asyncHandler(async (ctx) => {
  const q = getQuery(ctx);
  const result = await userService.searchUsers(ctx.db, q.q, { page: q.page, limit: q.limit });
  ctx.body = result;
});

const getStats = asyncHandler(async (ctx) => {
  const stats = await userService.stats(ctx.db);
  ctx.body = { data: stats };
});

const exportUsers = asyncHandler(async (ctx) => {
  const format = (ctx.query.format || 'csv').toLowerCase();
  if (format === 'json') {
    const { data } = await userService.listUsers(ctx.db, { page: 1, limit: 1000 });
    ctx.set('Content-Disposition', 'attachment; filename="users.json"');
    ctx.type = 'application/json';
    ctx.body = { data };
    return;
  }
  const csv = await userService.exportCsv(ctx.db);
  ctx.set('Content-Disposition', 'attachment; filename="users.csv"');
  ctx.type = 'text/csv; charset=utf-8';
  ctx.body = csv;
});

const importUsers = asyncHandler(async (ctx) => {
  const items = Array.isArray(ctx.request.body) ? ctx.request.body : ctx.request.body?.users;
  if (!Array.isArray(items) || items.length === 0) {
    ctx.status = 400;
    ctx.body = { error: 'Validation failed', details: [{ field: 'body', message: 'Ожидается массив пользователей' }] };
    return;
  }
  const created = [];
  const errors = [];
  for (const [i, item] of items.entries()) {
    try {
      const user = await userService.createUser(ctx.db, item);
      created.push(user);
    } catch (err) {
      errors.push({ index: i, email: item?.email, error: err.message });
    }
  }
  ctx.status = 201;
  ctx.body = { data: { created: created.length, errors, users: created } };
});

const uploadAvatar = asyncHandler(async (ctx) => {
  if (!ctx.request.file) {
    ctx.status = 400;
    ctx.body = { error: 'Validation failed', details: [{ field: 'avatar', message: 'Файл не загружен' }] };
    return;
  }
  const file = ctx.request.file;
  const avatar = { filename: file.filename, originalname: file.originalname, size: file.size, mimetype: file.mimetype };
  const user = await userService.updateUser(ctx.db, ctx.params.id, { avatar });
  ctx.body = { data: user, avatar };
});

module.exports = {
  listUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  searchUsers,
  getStats,
  exportUsers,
  importUsers,
  uploadAvatar,
};
