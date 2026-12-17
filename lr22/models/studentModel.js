'use strict';

const SORT_MAP = {
  name_asc: 'name ASC',
  name_desc: 'name DESC',
  grade_asc: 'grade ASC',
  grade_desc: 'grade DESC',
  created_asc: 'created_at ASC',
  created_desc: 'created_at DESC',
};

function buildWhere(options) {
  const where = [];
  const params = [];
  const { group_name, course, grade_min, grade_max } = options;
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
  return { whereSql: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

async function findAll(db, options = {}) {
  const limit = Number(options.limit || 10);
  const offset = Number(options.offset || 0);
  const { whereSql, params } = buildWhere(options);
  const order = SORT_MAP[options.sort] || SORT_MAP.created_desc;

  const [countRows] = await db.query(`SELECT COUNT(*) AS total FROM students ${whereSql}`, params);
  const total = countRows[0].total;
  const [rows] = await db.query(
    `SELECT id, name, group_name, course, grade, created_at FROM students ${whereSql} ORDER BY ${order} LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return {
    data: rows,
    pagination: { total, limit, offset, pages: Math.ceil(total / limit) },
  };
}

async function findById(db, id) {
  const [rows] = await db.query('SELECT * FROM students WHERE id = ?', [id]);
  return rows[0] || null;
}

async function create(db, data) {
  const [result] = await db.query(
    'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
    [data.name, data.group_name, data.course, data.grade]
  );
  return findById(db, result.insertId);
}

async function createWithId(db, data) {
  const [result] = await db.query(
    'INSERT INTO students (id, name, group_name, course, grade) VALUES (?, ?, ?, ?, ?)',
    [data.id, data.name, data.group_name, data.course, data.grade]
  );
  return findById(db, result.insertId);
}

async function update(db, id, data) {
  const current = await findById(db, id);
  if (!current) return null;
  const merged = { ...current, ...data };
  const [result] = await db.query(
    'UPDATE students SET name = ?, group_name = ?, course = ?, grade = ? WHERE id = ?',
    [merged.name, merged.group_name, merged.course, merged.grade, id]
  );
  return result.affectedRows ? findById(db, id) : null;
}

async function remove(db, id) {
  const [result] = await db.query('DELETE FROM students WHERE id = ?', [id]);
  return result.affectedRows;
}

async function stats(db) {
  const [summary] = await db.query(
    'SELECT COUNT(*) AS total, AVG(grade) AS averageGrade, MIN(grade) AS minGrade, MAX(grade) AS maxGrade FROM students'
  );
  const [byGroup] = await db.query(
    'SELECT group_name, COUNT(*) AS count FROM students GROUP BY group_name ORDER BY group_name'
  );
  const s = summary[0];
  return {
    total: s.total,
    averageGrade: s.averageGrade === null ? null : Number(Number(s.averageGrade).toFixed(2)),
    minGrade: s.minGrade,
    maxGrade: s.maxGrade,
    byGroup: byGroup.reduce((acc, row) => {
      acc[row.group_name] = row.count;
      return acc;
    }, {}),
  };
}

async function batchCreate(connection, students) {
  let created = 0;
  for (const item of students) {
    await connection.query(
      'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
      [item.name, item.group_name, item.course, item.grade]
    );
    created += 1;
  }
  return created;
}

module.exports = {
  findAll,
  findById,
  create,
  createWithId,
  update,
  remove,
  stats,
  batchCreate,
};
