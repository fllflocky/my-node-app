'use strict';

const { MongoClient } = require('mongodb');
const config = require('./env');

const STUDENT_VALIDATOR = {
  $jsonSchema: {
    bsonType: 'object',
    required: ['name', 'group_name', 'course', 'grade'],
    properties: {
      name: { bsonType: 'string', minLength: 2, maxLength: 100, description: 'имя студента' },
      group_name: { bsonType: 'string', pattern: '^ББМО-\\d{2}-\\d{2}$', description: 'группа ББМО-XX-XX' },
      course: { bsonType: 'int', minimum: 1, maximum: 4 },
      grade: { bsonType: ['double', 'int', 'null'], minimum: 0, maximum: 5 },
      email: { bsonType: ['string', 'null'] },
      created_at: { bsonType: 'date' },
    },
  },
};

function createClient(overrides = {}) {
  return new MongoClient(overrides.uri || config.uri, {
    heartbeatFrequencyMS: 3000,
    ...overrides.options,
  });
}

async function connect(overrides = {}) {
  const client = createClient(overrides);
  await client.connect();
  return { client, db: client.db(config.dbName) };
}

/** Коллекция students с валидацией на уровне MongoDB (JSON Schema). */
async function ensureValidator(db) {
  const collections = (await db.listCollections({ name: 'students' }).toArray()).map((c) => c.name);
  if (collections.includes('students')) {
    await db.command({ collMod: 'students', validator: STUDENT_VALIDATOR, validationLevel: 'moderate' });
  } else {
    await db.createCollection('students', { validator: STUDENT_VALIDATOR, validationLevel: 'moderate' });
  }
}

async function safeIndexes(collection) {
  try {
    return await collection.indexes();
  } catch (err) {
    if (err.code === 26 || err.codeName === 'NamespaceNotFound') return [];
    throw err;
  }
}

async function ensureIndexes(db) {
  const students = db.collection('students');
  const names = new Set((await safeIndexes(students)).map((i) => i.name));
  const created = [];

  async function make(name, keys, options = {}) {
    if (names.has(name)) return;
    await students.createIndex(keys, { name, ...options });
    created.push(name);
  }

  await make('group_name_1', { group_name: 1 });
  await make('group_name_1_grade_-1', { group_name: 1, grade: -1 });
  await make('email_1', { email: 1 }, { unique: true, sparse: true });
  await make('name_text', { name: 'text' });

  const groups = db.collection('groups');
  const groupNames = new Set((await safeIndexes(groups)).map((i) => i.name));
  if (!groupNames.has('name_1')) {
    await groups.createIndex({ name: 1 }, { name: 'name_1', unique: true });
  }
  return created;
}

module.exports = { createClient, connect, ensureValidator, ensureIndexes, STUDENT_VALIDATOR };
