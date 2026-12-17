'use strict';

const cache = require('./cache');
const model = require('../models/studentModel');
const { validateStudent } = require('../utils/validation');

function listKey(options) {
  return `students:list:${JSON.stringify(options)}`;
}

async function list(db, options) {
  const key = listKey(options);
  const cached = cache.get(key);
  if (cached) return cached;
  const result = await model.findAll(db, options);
  cache.set(key, result);
  return result;
}

async function getById(db, id) {
  const key = `students:id:${id}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const row = await model.findById(db, id);
  if (row) cache.set(key, row);
  return row;
}

async function create(db, data) {
  const clean = validateStudent(data);
  const row = await model.create(db, clean);
  cache.invalidate('students:');
  return row;
}

async function update(db, id, data) {
  const clean = validateStudent(data, { partial: true });
  const row = await model.update(db, id, clean);
  cache.invalidate('students:');
  return row;
}

async function remove(db, id) {
  const affected = await model.remove(db, id);
  cache.invalidate('students:');
  return affected;
}

async function stats(db) {
  const key = 'students:stats';
  const cached = cache.get(key);
  if (cached) return cached;
  const result = await model.stats(db);
  cache.set(key, result);
  return result;
}

async function batchCreate(db, items) {
  if (!Array.isArray(items) || !items.length) {
    throw Object.assign(new Error('Тело запроса должно быть непустым массивом'), { code: 'VALIDATION_ERROR' });
  }
  const cleanItems = items.map((item) => {
    const clean = validateStudent(item);
    if (item.id !== undefined) clean.id = Number(item.id);
    return clean;
  });

  const connection = await db.getConnection();
  let created = 0;
  try {
    await connection.beginTransaction();
    console.log('[TRANSACTION] BEGIN');
    for (const item of cleanItems) {
      if (item.id !== undefined) {
        await model.createWithId(connection, item);
      } else {
        await model.create(connection, item);
      }
      created += 1;
    }
    await connection.commit();
    console.log('[TRANSACTION] COMMIT');
  } catch (err) {
    await connection.rollback();
    console.log('[TRANSACTION] ROLLBACK');
    throw err;
  } finally {
    // Обязательное освобождение соединения.
    connection.release();
    console.log('[TRANSACTION] connection.release()');
  }

  cache.invalidate('students:');
  return { created, transaction: 'committed' };
}

module.exports = { list, getById, create, update, remove, stats, batchCreate };
