'use strict';

/**
 * ПростойRunner миграций для ЛР22.
 * Команды: npm run migrate / npm run migrate:rollback
 */

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const config = require('../config/env');
const { baseConfig } = require('../config/db');

const MIGRATIONS_DIR = __dirname;

function splitSql(section) {
  return section
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith('--'));
}

function readMigration(file) {
  const text = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
  const [upPart, downPart = ''] = text.split(/--\s*\+down/i);
  const up = upPart.replace(/--\s*\+up/i, '');
  return { file, up: splitSql(up), down: splitSql(downPart) };
}

function migrationFiles() {
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => /^\d+_.*\.sql$/i.test(f))
    .sort();
}

async function openConnection() {
  return mysql.createConnection({
    ...baseConfig(),
    multipleStatements: false,
  });
}

async function ensureTable(connection) {
  await connection.query(`
    CREATE TABLE IF NOT EXISTS migrations (
      name VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
}

async function appliedNames(connection) {
  const [rows] = await connection.query('SELECT name FROM migrations ORDER BY name');
  return rows.map((r) => r.name);
}

async function up() {
  const connection = await openConnection();
  try {
    await ensureTable(connection);
    const applied = new Set(await appliedNames(connection));
    let count = 0;
    for (const file of migrationFiles()) {
      if (applied.has(file)) continue;
      const migration = readMigration(file);
      for (const sql of migration.up) {
        await connection.query(sql);
      }
      await connection.query('INSERT INTO migrations (name) VALUES (?)', [file]);
      console.log(`[MIGRATE] Применена: ${file}`);
      count += 1;
    }
    console.log(`[INFO] Миграции применены: ${count}`);
    return count;
  } finally {
    await connection.end();
  }
}

async function down() {
  const connection = await openConnection();
  try {
    await ensureTable(connection);
    const applied = await appliedNames(connection);
    if (!applied.length) {
      console.log('[INFO] Нет применённых миграций');
      return 0;
    }
    const last = applied[applied.length - 1];
    const migration = readMigration(last);
    for (const sql of migration.down) {
      await connection.query(sql);
    }
    await connection.query('DELETE FROM migrations WHERE name = ?', [last]);
    console.log(`[MIGRATE] Откачена: ${last}`);
    return 1;
  } finally {
    await connection.end();
  }
}

async function run(direction = 'up') {
  if (direction === 'up') return up();
  if (direction === 'down') return down();
  throw new Error('Использование: node migrations/migrate.js up|down');
}

if (require.main === module) {
  run(process.argv[2] || 'up').catch((err) => {
    console.error('[MIGRATE ERROR]', err.message);
    process.exit(1);
  });
}

module.exports = { up, down, run };
