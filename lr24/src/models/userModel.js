'use strict';

const { ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');
const { NotFoundError, ConflictError, ValidationError } = require('../utils/errors');

const ALLOWED_SORT = new Set(['name', 'email', 'age', 'course', 'group_name', 'created_at']);
const SAFE_FIELDS = { password_hash: 0, refresh_tokens: 0 };

function toObjectId(id) {
  if (!ObjectId.isValid(id)) throw new NotFoundError('User not found');
  return new ObjectId(id);
}

function publicUser(doc) {
  if (!doc) return null;
  const { password_hash, refresh_tokens, ...rest } = doc;
  return rest;
}

function buildFilter({ group_name, course, age_min, age_max, search, includeDeleted = false }) {
  const filter = {};
  if (!includeDeleted) filter.deleted_at = null;
  if (group_name) filter.group_name = group_name;
  if (course !== undefined) filter.course = course;
  if (age_min !== undefined || age_max !== undefined) {
    filter.age = {};
    if (age_min !== undefined) filter.age.$gte = age_min;
    if (age_max !== undefined) filter.age.$lte = age_max;
  }
  if (search) {
    filter.$text = { $search: search };
  }
  return filter;
}

function buildSort(sort) {
  if (!sort) return { created_at: -1 };
  const desc = sort.startsWith('-');
  const field = desc ? sort.slice(1) : sort;
  if (!ALLOWED_SORT.has(field)) throw new ValidationError('Недопустимое поле сортировки', [{ field: 'sort', message: `Допустимо: ${[...ALLOWED_SORT].join(', ')}` }]);
  return { [field]: desc ? -1 : 1 };
}

class User {
  static collection(db) {
    return db.collection('users');
  }

  static async findAll(db, options = {}) {
    const page = options.page ?? 1;
    const limit = options.limit ?? 10;
    const skip = (page - 1) * limit;
    const filter = buildFilter(options);
    const sort = buildSort(options.sort);
    const projection = options.search ? { ...SAFE_FIELDS, score: { $meta: 'textScore' } } : SAFE_FIELDS;
    const cursor = this.collection(db).find(filter, { projection });
    if (options.search) cursor.sort({ score: { $meta: 'textScore' } });
    else cursor.sort(sort);
    const [data, total] = await Promise.all([
      cursor.skip(skip).limit(limit).toArray(),
      this.collection(db).countDocuments(filter),
    ]);
    return { data, pagination: { total, page, limit, pages: Math.ceil(total / limit) || 1 } };
  }

  static async search(db, q, options = {}) {
    return this.findAll(db, { ...options, search: q });
  }

  static async findById(db, id, { includeDeleted = false } = {}) {
    const filter = { _id: toObjectId(id) };
    if (!includeDeleted) filter.deleted_at = null;
    const doc = await this.collection(db).findOne(filter, { projection: SAFE_FIELDS });
    return doc;
  }

  static async findByEmail(db, email, { includePassword = false } = {}) {
    const projection = includePassword ? {} : SAFE_FIELDS;
    return this.collection(db).findOne({ email: email.toLowerCase(), deleted_at: null }, { projection });
  }

  static async create(db, data) {
    const now = new Date();
    const doc = {
      name: data.name,
      email: data.email.toLowerCase(),
      group_name: data.group_name,
      age: data.age,
      course: data.course ?? null,
      role: data.role || 'user',
      password_hash: data.password ? await bcrypt.hash(data.password, 10) : null,
      refresh_tokens: [],
      created_at: now,
      updated_at: now,
      deleted_at: null,
    };
    try {
      const result = await this.collection(db).insertOne(doc);
      return publicUser({ ...doc, _id: result.insertedId });
    } catch (err) {
      if (err.code === 11000) throw new ConflictError('Email already exists');
      throw err;
    }
  }

  static async update(db, id, data) {
    const _id = toObjectId(id);
    const update = { ...data, updated_at: new Date() };
    if (update.email) update.email = update.email.toLowerCase();
    if (update.password) {
      update.password_hash = await bcrypt.hash(update.password, 10);
      delete update.password;
    }
    try {
      const result = await this.collection(db).findOneAndUpdate(
        { _id, deleted_at: null },
        { $set: update },
        { returnDocument: 'after', projection: SAFE_FIELDS }
      );
      if (!result) throw new NotFoundError('User not found');
      return result;
    } catch (err) {
      if (err.code === 11000) throw new ConflictError('Email already exists');
      throw err;
    }
  }

  static async delete(db, id) {
    const result = await this.collection(db).findOneAndUpdate(
      { _id: toObjectId(id), deleted_at: null },
      { $set: { deleted_at: new Date(), updated_at: new Date() } },
      { returnDocument: 'after', projection: SAFE_FIELDS }
    );
    if (!result) throw new NotFoundError('User not found');
    return result;
  }

  static async addRefreshToken(db, id, token) {
    await this.collection(db).updateOne({ _id: toObjectId(id) }, { $push: { refresh_tokens: token } });
  }

  static async removeRefreshToken(db, id, token) {
    await this.collection(db).updateOne({ _id: toObjectId(id) }, { $pull: { refresh_tokens: token } });
  }

  static async hasRefreshToken(db, id, token) {
    const doc = await this.collection(db).findOne({ _id: toObjectId(id), refresh_tokens: token }, { projection: { _id: 1 } });
    return Boolean(doc);
  }

  static async stats(db) {
    const [summary] = await this.collection(db).aggregate([
      { $match: { deleted_at: null } },
      {
        $facet: {
          total: [{ $count: 'count' }],
          averageAge: [{ $group: { _id: null, avg: { $avg: '$age' } } }],
          byGroup: [{ $group: { _id: '$group_name', count: { $sum: 1 } } }, { $sort: { _id: 1 } }],
          byCourse: [{ $group: { _id: '$course', count: { $sum: 1 } } }, { $sort: { _id: 1 } }],
        },
      },
    ]).toArray();

    const toMap = (arr, key = '_id') => Object.fromEntries(arr.filter((x) => x[key] != null).map((x) => [String(x[key]), x.count ?? x.avg]));
    const byGroup = Object.fromEntries((summary.byGroup || []).map((x) => [x._id, x.count]));
    const byCourse = Object.fromEntries((summary.byCourse || []).filter((x) => x._id != null).map((x) => [String(x._id), x.count]));

    return {
      total: summary.total[0]?.count || 0,
      averageAge: summary.averageAge[0]?.avg ? Number(summary.averageAge[0].avg.toFixed(2)) : null,
      byGroup,
      byCourse,
    };
  }
}

module.exports = { User, publicUser, buildFilter, buildSort, ALLOWED_SORT };
