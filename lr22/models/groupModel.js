'use strict';

async function findAll(db) {
  const [rows] = await db.query('SELECT id, name, created_at FROM `groups` ORDER BY id');
  return rows;
}

async function findById(db, id) {
  const [rows] = await db.query('SELECT id, name, created_at FROM `groups` WHERE id = ?', [id]);
  return rows[0] || null;
}

async function create(db, name) {
  const [result] = await db.query('INSERT INTO `groups` (name) VALUES (?)', [name]);
  return findById(db, result.insertId);
}

async function studentsByGroup(db, id) {
  const group = await findById(db, id);
  if (!group) return null;
  const [rows] = await db.query(
    'SELECT id, name, group_name, course, grade FROM students WHERE group_name = ? ORDER BY id',
    [group.name]
  );
  return { group, students: rows };
}

module.exports = { findAll, findById, create, studentsByGroup };
