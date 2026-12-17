'use strict';

const { validateStudent } = require('../models/validation');
const { objectId, buildFilter, sortSpec } = require('../models/studentModel');

/**
 * Data Access Object для MongoDB-коллекции students.
 * Все обращения к БД идут через этот класс; логирование и метрики — через log().
 */
class StudentDAO {
  constructor(db, log = () => {}) {
    this.db = db;
    this.collection = db.collection('students');
    this.log = log;
  }

  async run(operation, fn) {
    const started = Date.now();
    try {
      const result = await fn();
      this.log(operation, Date.now() - started);
      return result;
    } catch (err) {
      this.log(operation, Date.now() - started, err);
      throw err;
    }
  }

  async create(data) {
    const clean = validateStudent(data);
    const doc = {
      ...clean,
      created_at: new Date(),
    };
    return this.run('insertOne', async () => {
      const result = await this.collection.insertOne(doc);
      return this.collection.findOne({ _id: result.insertedId });
    });
  }

  async findById(id) {
    return this.run('findOne', () => this.collection.findOne({ _id: objectId(id) }));
  }

  async findAll(options = {}) {
    const limit = Number(options.limit || 10);
    const offset = Number(options.offset || 0);
    const filter = buildFilter(options);
    return this.run('find + countDocuments', async () => {
      const total = await this.collection.countDocuments(filter);
      const data = await this.collection
        .find(filter)
        .sort(sortSpec(options.sort))
        .skip(offset)
        .limit(limit)
        .toArray();
      return {
        data,
        pagination: { total, limit, offset, pages: Math.ceil(total / limit) },
      };
    });
  }

  async update(id, data) {
    const clean = validateStudent(data, { partial: true });
    return this.run('updateOne', async () => {
      const current = await this.collection.findOne({ _id: objectId(id) });
      if (!current) return null;
      const result = await this.collection.updateOne(
        { _id: current._id },
        { $set: clean }
      );
      return result.modifiedCount || result.matchedCount
        ? this.collection.findOne({ _id: current._id })
        : null;
    });
  }

  async delete(id) {
    return this.run('deleteOne', async () => {
      const result = await this.collection.deleteOne({ _id: objectId(id) });
      return result.deletedCount;
    });
  }

  async search(query) {
    return this.run('find($text)', async () => {
      const data = await this.collection
        .find(
          { $text: { $search: String(query) } },
          { projection: { score: { $meta: 'textScore' }, name: 1, group_name: 1, grade: 1, _id: 0 } }
        )
        .sort({ score: { $meta: 'textScore' } })
        .limit(20)
        .toArray();
      return { found: data.length, data };
    });
  }

  async getStats() {
    return this.run('aggregate(stats)', async () => {
      const [summary] = await this.collection.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            averageGrade: { $avg: '$grade' },
            minGrade: { $min: '$grade' },
            maxGrade: { $max: '$grade' },
          },
        },
      ]).toArray();
      const byGroup = await this.collection.aggregate([
        { $group: { _id: '$group_name', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]).toArray();
      const s = summary || { total: 0, averageGrade: null, minGrade: null, maxGrade: null };
      return {
        total: s.total,
        averageGrade: s.averageGrade === null ? null : Number(s.averageGrade.toFixed(2)),
        minGrade: s.minGrade,
        maxGrade: s.maxGrade,
        byGroup: byGroup.reduce((acc, row) => {
          acc[row._id] = row.count;
          return acc;
        }, {}),
      };
    });
  }

  async batchCreate(items, session) {
    const cleanItems = items.map((item) => {
      const clean = validateStudent(item);
      return { ...clean, created_at: new Date() };
    });
    return this.run('insertMany (session)', async () => {
      const result = await this.collection.insertMany(cleanItems, { session, ordered: true });
      return result.insertedCount;
    });
  }
}

module.exports = StudentDAO;
