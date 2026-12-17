'use strict';

const cache = require('./cache');
const StudentDAO = require('../dao/StudentDAO');

function dao(db, log) {
  return new StudentDAO(db, log);
}

function listKey(options) {
  return `students:list:${JSON.stringify(options)}`;
}

async function list(db, log, options) {
  const key = listKey(options);
  const cached = cache.get(key);
  if (cached) return cached;
  const result = await dao(db, log).findAll(options);
  cache.set(key, result);
  return result;
}

async function getById(db, log, id) {
  const key = `students:id:${id}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const row = await dao(db, log).findById(id);
  if (row) cache.set(key, row);
  return row;
}

async function create(db, log, data) {
  const row = await dao(db, log).create(data);
  cache.invalidate('students:');
  return row;
}

async function update(db, log, id, data) {
  const row = await dao(db, log).update(id, data);
  cache.invalidate('students:');
  return row;
}

async function remove(db, log, id) {
  const affected = await dao(db, log).delete(id);
  cache.invalidate('students:');
  return affected;
}

async function search(db, log, query) {
  if (!query) return { found: 0, data: [] };
  const key = `students:search:${query}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const result = await dao(db, log).search(query);
  cache.set(key, result);
  return result;
}

async function stats(db, log) {
  const key = 'students:stats';
  const cached = cache.get(key);
  if (cached) return cached;
  const result = await dao(db, log).getStats();
  cache.set(key, result);
  return result;
}

async function batchCreate(db, log, items) {
  if (!Array.isArray(items) || !items.length) {
    const err = new Error('Тело запроса должно быть непустым массивом');
    err.code = 'VALIDATION_ERROR';
    throw err;
  }

  const session = db.client.startSession();
  let inserted = 0;
  try {
    log('BEGIN TRANSACTION', 0);
    session.startTransaction();
    inserted = await dao(db, log).batchCreate(items, session);
    await session.commitTransaction();
    log('COMMIT', 0);
  } catch (err) {
    await session.abortTransaction();
    log('ABORT', 0, err);
    throw err;
  } finally {
    // Обязательное закрытие сессии.
    session.endSession();
    log('SESSION END', 0);
  }

  cache.invalidate('students:');
  return { inserted, transaction: 'committed' };
}

module.exports = { list, getById, create, update, remove, search, stats, batchCreate };
