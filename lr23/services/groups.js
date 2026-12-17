'use strict';

const cache = require('./cache');
const model = require('../models/groupModel');

async function list(db, log) {
  const key = 'groups:list';
  const cached = cache.get(key);
  if (cached) return cached;
  const started = Date.now();
  const rows = await model.findAll(db);
  log('groups.find', Date.now() - started);
  cache.set(key, rows);
  return rows;
}

async function create(db, log, data) {
  const started = Date.now();
  const row = await model.create(db, data.name);
  log('groups.insertOne', Date.now() - started);
  cache.invalidate('groups:');
  return row;
}

async function studentsByGroup(db, log, name) {
  const started = Date.now();
  const result = await model.studentsByGroup(db, name);
  log('groups.students', Date.now() - started);
  return result;
}

module.exports = { list, create, studentsByGroup };
