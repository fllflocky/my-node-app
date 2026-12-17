'use strict';

const { validateStudent } = require('../utils/validation');

const SORT_MAP = {
  name_asc: 'name ASC',
  name_desc: 'name DESC',
  grade_asc: 'grade ASC',
  grade_desc: 'grade DESC',
  created_asc: 'created_at ASC',
  created_desc: 'created_at DESC',
};

/**
 * Data Access Object для таблицы students.
 * Инкапсулирует SQL; наружу отдаёт только Promise-методы.
 */
class StudentDAO {
  constructor(pool) {
    this.pool = pool;
  }

  async ensureTable() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS students (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL,
        group_name VARCHAR(20) NOT NULL,
        course INT NOT NULL,
        grade DECIMAL(3,2),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  async create(data) {
    const clean = validateStudent(data);
    const [result] = await this.pool.query(
      'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
      [clean.name, clean.group_name, clean.course, clean.grade]
    );
    return this.findById(result.insertId);
  }

  async findById(id) {
    const [rows] = await this.pool.query('SELECT * FROM students WHERE id = ?', [id]);
    return rows[0] || null;
  }

  async findAll(options = {}) {
    const {
      limit = 10,
      offset = 0,
      group_name,
      course,
      grade_min,
      grade_max,
      sort = 'created_desc',
    } = options;

    const where = [];
    const params = [];
    if (group_name) {
      where.push('group_name = ?');
      params.push(group_name);
    }
    if (course !== undefined && course !== null && course !== '') {
      where.push('course = ?');
      params.push(Number(course));
    }
    if (grade_min !== undefined && grade_min !== null && grade_min !== '') {
      where.push('grade >= ?');
      params.push(Number(grade_min));
    }
    if (grade_max !== undefined && grade_max !== null && grade_max !== '') {
      where.push('grade <= ?');
      params.push(Number(grade_max));
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const orderSql = SORT_MAP[sort] || SORT_MAP.created_desc;

    const [countRows] = await this.pool.query(
      `SELECT COUNT(*) AS total FROM students ${whereSql}`,
      params
    );
    const total = countRows[0].total;

    const [rows] = await this.pool.query(
      `SELECT * FROM students ${whereSql} ORDER BY ${orderSql} LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]
    );

    return {
      data: rows,
      total,
      page: Math.floor(Number(offset) / Number(limit)) + 1,
      pages: Math.ceil(total / Number(limit)),
      limit: Number(limit),
      offset: Number(offset),
    };
  }

  async update(id, data) {
    const current = await this.findById(id);
    if (!current) return null;
    const merged = { ...current, ...data };
    const clean = validateStudent(merged);
    const [result] = await this.pool.query(
      'UPDATE students SET name = ?, group_name = ?, course = ?, grade = ? WHERE id = ?',
      [clean.name, clean.group_name, clean.course, clean.grade, id]
    );
    return result.affectedRows > 0 ? this.findById(id) : null;
  }

  async delete(id) {
    const [result] = await this.pool.query('DELETE FROM students WHERE id = ?', [id]);
    return result.affectedRows;
  }

  async search(query) {
    const like = `%${query}%`;
    const [rows] = await this.pool.query(
      'SELECT id, name, group_name, grade FROM students WHERE name LIKE ? ORDER BY name ASC',
      [like]
    );
    return rows;
  }

  async getStats() {
    const [summary] = await this.pool.query(
      'SELECT COUNT(*) AS total, AVG(grade) AS averageGrade, MIN(grade) AS minGrade, MAX(grade) AS maxGrade FROM students'
    );
    const [byGroup] = await this.pool.query(
      'SELECT group_name AS name, COUNT(*) AS count FROM students GROUP BY group_name ORDER BY group_name'
    );
    const [byCourse] = await this.pool.query(
      'SELECT course, COUNT(*) AS count FROM students GROUP BY course ORDER BY course'
    );
    const s = summary[0];
    return {
      total: s.total,
      averageGrade: s.averageGrade === null ? null : Number(Number(s.averageGrade).toFixed(2)),
      minGrade: s.minGrade,
      maxGrade: s.maxGrade,
      byGroup: byGroup.map((r) => [r.name, r.count]),
      byCourse: byCourse.map((r) => [r.course, r.count]),
    };
  }
}

module.exports = StudentDAO;
