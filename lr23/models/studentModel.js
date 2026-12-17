'use strict';

const { ObjectId } = require('mongodb');

const SORT_MAP = {
  name_asc: { name: 1 },
  name_desc: { name: -1 },
  grade_asc: { grade: 1 },
  grade_desc: { grade: -1 },
  created_asc: { created_at: 1 },
  created_desc: { created_at: -1 },
};

function objectId(id) {
  if (!ObjectId.isValid(id)) {
    const err = new Error(`Некорректный ObjectId: ${id}`);
    err.code = 'BAD_OBJECT_ID';
    throw err;
  }
  return new ObjectId(id);
}

function buildFilter(options = {}) {
  const filter = {};
  if (options.group_name) filter.group_name = options.group_name;
  if (options.course !== undefined && options.course !== null && options.course !== '') {
    filter.course = Number(options.course);
  }
  if (options.grade_min !== undefined && options.grade_min !== null && options.grade_min !== '') {
    filter.grade = { ...(filter.grade || {}), $gte: Number(options.grade_min) };
  }
  if (options.grade_max !== undefined && options.grade_max !== null && options.grade_max !== '') {
    filter.grade = { ...(filter.grade || {}), $lte: Number(options.grade_max) };
  }
  return filter;
}

function sortSpec(sort) {
  return SORT_MAP[sort] || SORT_MAP.created_desc;
}

module.exports = { objectId, buildFilter, sortSpec, SORT_MAP };
