'use strict';

const cache = require('./cache');
const model = require('../models/groupModel');
const { validateGroup } = require('../utils/validation');

async function list(db) {
  const key = 'groups:list';
  const cached = cache.get(key);
  if (cached) return cached;
  const rows = await model.findAll(db);
  cache.set(key, rows);
  return rows;
}

async function create(db, data) {
  const clean = validateGroup(data);
  const row = await model.create(db, clean.name);
  cache.invalidate('groups:');
  return row;
}

async function studentsByGroup(db, id) {
  const key = `groups:students:${id}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const result = await model.studentsByGroup(db, id);
  if (result) cache.set(key, result);
  return result;
}

module.exports = { list, create, studentsByGroup };
