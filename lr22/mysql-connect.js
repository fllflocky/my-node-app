'use strict';

/**
 * ЛР22 - Задание 1 (базовый уровень)
 * Одиночное соединение vs пул соединений.
 * Запуск: node mysql-connect.js
 * Ошибка неверного пароля: node mysql-connect.js --wrong-password
 */

const config = require('./config/env');
const { createConnection, createPool } = require('./config/db');
const { describe } = require('./utils/db-errors');

const QUERY = 'SELECT VERSION() AS version, DATABASE() AS db, CURRENT_USER() AS user';

function printRow(row, prefix = '') {
  console.log(`${prefix}Версия MySQL: ${row.version}`);
  console.log(`${prefix}Текущая БД: ${row.db}`);
  console.log(`${prefix}Пользователь: ${row.user}`);
}

async function demoSingleConnection() {
  console.log('=== Одиночное соединение ===');
  let connection;
  try {
    connection = await createConnection();
    console.log('✔ Подключение установлено');
    const [rows] = await connection.query(QUERY);
    printRow(rows[0]);
    console.log('✖ Соединение закрыто\n');
  } catch (err) {
    console.log(`✖ ${describe(err)}\n`);
  } finally {
    if (connection) await connection.end().catch(() => {});
  }
}

async function demoPool() {
  console.log('=== Пул соединений ===');
  const pool = createPool();
  let connection;
  try {
    connection = await pool.getConnection();
    console.log(`✔ Пул создан (лимит: ${pool.pool.config.connectionLimit})`);
    const [rows] = await connection.query(QUERY);
    printRow(rows[0]);
    console.log(`Соединений в пуле (лимит): ${pool.pool.config.connectionLimit}`);
    console.log('✔ Пул готов к работе\n');
  } catch (err) {
    console.log(`✖ ${describe(err)}\n`);
  } finally {
    if (connection) connection.release();
    await pool.end().catch(() => {});
  }
}

async function demoWrongPassword() {
  console.log('=== Ошибка подключения (неверный пароль) ===');
  console.log(`Пользователь: ${config.user}`);
  let connection;
  try {
    connection = await createConnection({ password: `${config.password}_wrong` });
    console.log('(!) Неожиданно: подключение с неверным паролем удалось');
    await connection.end().catch(() => {});
  } catch (err) {
    console.log(`✖ ${describe(err)}`);
    console.log('✔ Ошибка ER_ACCESS_DENIED_ERROR обработана\n');
  }
}

async function main() {
  console.log(`Хост: ${config.host}:${config.port}, пользователь: ${config.user}, БД: ${config.database}\n`);
  if (process.argv.includes('--wrong-password')) {
    await demoWrongPassword();
    return;
  }
  await demoSingleConnection();
  await demoPool();
}

main().catch((err) => {
  console.error('Критическая ошибка:', err);
  process.exit(1);
});
