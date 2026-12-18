'use strict';

const { User } = require('../models/userModel');
const { NotFoundError, ConflictError } = require('../utils/errors');

function log(action, details) {
  const ts = new Date().toISOString().replace('T', ' ').slice(0, 19);
  console.log(`[${ts}] [SERVICE] ${action}${details ? ': ' + details : ''}`);
}

async function listUsers(db, options) {
  log('Получение списка пользователей');
  return User.findAll(db, options);
}

async function getUser(db, id) {
  const user = await User.findById(db, id);
  if (!user) throw new NotFoundError('User not found');
  return user;
}

async function createUser(db, data) {
  log(`Создание пользователя`, data.email);
  const existing = await User.findByEmail(db, data.email);
  if (existing) {
    log('Email уже существует', data.email);
    throw new ConflictError('Email already exists');
  }
  const user = await User.create(db, data);
  log('Email отправлен (имитация)', data.email);
  return user;
}

async function updateUser(db, id, data) {
  log(`Обновление пользователя ${id}`);
  if (data.email) {
    const existing = await User.findByEmail(db, data.email);
    if (existing && String(existing._id) !== String(id)) {
      throw new ConflictError('Email already exists');
    }
  }
  return User.update(db, id, data);
}

async function deleteUser(db, id) {
  log(`Удаление пользователя ${id}`);
  return User.delete(db, id);
}

async function searchUsers(db, q, options) {
  log(`Поиск пользователей: ${q}`);
  const result = await User.search(db, q, options);
  return { found: result.pagination.total, data: result.data };
}

async function stats(db) {
  log('Расчёт статистики');
  return User.stats(db);
}

async function exportCsv(db) {
  log('Экспорт CSV');
  const { data } = await User.findAll(db, { page: 1, limit: 1000, includeDeleted: false });
  const header = ['id', 'name', 'email', 'group_name', 'age', 'course', 'role', 'created_at'];
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = data.map((u) => [u._id, u.name, u.email, u.group_name, u.age, u.course, u.role, u.created_at?.toISOString?.() || ''].map(escape).join(','));
  return [header.join(','), ...rows].join('\n');
}

module.exports = {
  listUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  searchUsers,
  stats,
  exportCsv,
};
