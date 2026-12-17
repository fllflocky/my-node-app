'use strict';

const { objectId } = require('./studentModel');

async function findAll(db) {
  return db.collection('groups').find({}).sort({ name: 1 }).toArray();
}

async function findById(db, id) {
  return db.collection('groups').findOne({ _id: objectId(id) });
}

async function create(db, name) {
  const result = await db.collection('groups').insertOne({ name, created_at: new Date() });
  return db.collection('groups').findOne({ _id: result.insertedId });
}

async function studentsByGroup(db, name) {
  const students = await db.collection('students')
    .find({ group_name: name })
    .sort({ grade: -1 })
    .toArray();
  return { group: name, students };
}

module.exports = { findAll, findById, create, studentsByGroup };
