'use strict';

/**
 * ЛР22 - Задание 3 (продвинутый уровень)
 * Категории ошибок MySQL, пул, потоковый запрос, транзакции.
 * Запуск: node mysql-errors.js
 */

const mysql = require('mysql2');
const config = require('./config/env');
const { baseConfig, createConnection, createPool } = require('./config/db');
const { describe } = require('./utils/db-errors');

function logError(label, err) {
  const text = describe(err).replace(/^\[[^\]]+\]\s*/, '');
  console.log(`${label} ${text}`);
}

async function demoErrors(pool) {
  console.log('=== Демонстрация ошибок ===');

  try {
    await createConnection({ host: 'localhost', port: 9999 });
  } catch (err) {
    logError('[ECONNREFUSED]', err);
  }

  try {
    await createConnection({ password: `${config.password}_wrong` });
  } catch (err) {
    logError('[ER_ACCESS_DENIED_ERROR]', err);
  }

  try {
    await pool.query('SELECT * FRM students');
  } catch (err) {
    logError('[ER_PARSE_ERROR]', err);
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS students (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(100) NOT NULL,
      group_name VARCHAR(20) NOT NULL,
      course INT NOT NULL,
      grade DECIMAL(3,2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  await pool.query('DELETE FROM students WHERE id = 1');
  await pool.query(
    'INSERT INTO students (id, name, group_name, course, grade) VALUES (1, ?, ?, ?, ?)',
    ['Дубликат', config.group, 2, 4.0]
  );
  try {
    await pool.query(
      'INSERT INTO students (id, name, group_name, course, grade) VALUES (1, ?, ?, ?, ?)',
      ['Ещё один', config.group, 2, 4.0]
    );
  } catch (err) {
    logError('[ER_DUP_ENTRY]', err);
  }

  try {
    await pool.query(
      'INSERT INTO students (name, group_name, course, grade) VALUES (NULL, ?, ?, ?)',
      [config.group, 2, 4.0]
    );
  } catch (err) {
    logError('[ER_BAD_NULL_ERROR]', err);
  }

  // Внешний ключ: отдельные демонстрационные таблицы, чтобы не трогать основную схему.
  await pool.query(`CREATE TABLE IF NOT EXISTS groups_demo (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(20) NOT NULL UNIQUE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await pool.query(`CREATE TABLE IF NOT EXISTS students_fk_demo (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    group_id INT NOT NULL,
    CONSTRAINT fk_students_group FOREIGN KEY (group_id) REFERENCES groups_demo(id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await pool.query('INSERT IGNORE INTO groups_demo (id, name) VALUES (1, ?)', [config.group]);
  try {
    await pool.query(
      'INSERT INTO students_fk_demo (name, group_id) VALUES (?, ?)',
      ['Нет такой группы', 9999]
    );
  } catch (err) {
    logError('[ER_NO_REFERENCED_ROW]', err);
  }

  console.log('');
}

function demoPoolErrors() {
  console.log('=== Обработка ошибок пула ===');
  // Сервер является EventEmitter; у mysql2/promise доступен через pool.pool.
  const pool = createPool();
  let currentPool = pool;

  const onPoolError = (err) => {
    logError('[POOL ERROR]', err);
    if (err.code === 'PROTOCOL_CONNECTION_LOST' || err.fatal) {
      console.log('[POOL] Пересоздание пула...');
      const old = currentPool;
      currentPool = createPool();
      setTimeout(() => old.end().catch(() => {}), 0);
      console.log('[POOL] Новый пул готов\n');
    }
  };

  pool.pool.on('error', onPoolError);
  // Имитируем критическую ошибку пула.
  const lost = new Error('PROTOCOL_CONNECTION_LOST');
  lost.code = 'PROTOCOL_CONNECTION_LOST';
  lost.fatal = true;
  pool.pool.emit('error', lost);

  setTimeout(async () => {
    await currentPool.end().catch(() => {});
  }, 50);
}

async function generateBigData(pool) {
  console.log('=== Потоковый запрос ===');
  await pool.query('DROP TABLE IF EXISTS big_data');
  await pool.query(`CREATE TABLE big_data (
    id INT PRIMARY KEY,
    payload TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  const total = 100000;
  const batchSize = 1000;
  for (let start = 1; start <= total; start += batchSize) {
    const values = [];
    const placeholders = [];
    for (let id = start; id < start + batchSize && id <= total; id++) {
      placeholders.push('(?, ?)');
      values.push(id, `${config.group}-record-${id}`.padEnd(1000, 'x'));
    }
    await pool.query(
      `INSERT INTO big_data (id, payload) VALUES ${placeholders.join(', ')}`,
      values
    );
  }
  console.log(`Сгенерировано записей: ${total} (размер payload ~1 КБ)`);
}

function memoryDelta(before) {
  return Math.max(0, Math.round((process.memoryUsage().heapUsed - before) / 1024 / 1024));
}

async function demoFullSelect(pool) {
  const before = process.memoryUsage().heapUsed;
  const [rows] = await pool.query('SELECT * FROM big_data');
  const bytes = Buffer.byteLength(JSON.stringify(rows), 'utf8');
  const delta = memoryDelta(before);
  console.log('Сравнение: SELECT целиком');
  console.log(`✔ Получено строк: ${rows.length}, объём данных: ~${(bytes / 1024 / 1024).toFixed(1)} МБ, прирост heap: ${delta} МБ`);
  console.log('  Память растёт пропорционально размеру выборки: при 100000 строках по ~5 КБ');
  console.log('  выборка займёт ~500 МБ и приведёт к JavaScript heap out of memory');
  console.log('  .stream() обрабатывает строки по одной и не удерживает всю выборку в памяти\n');
}

function demoStreamSelect() {
  console.log('Чтение 100000 записей...');
  return new Promise((resolve, reject) => {
    const rawConfig = { ...baseConfig(), connectionLimit: 10 };
    const pool = mysql.createPool(rawConfig);
    pool.getConnection((connErr, connection) => {
      if (connErr) return reject(connErr);

      const before = process.memoryUsage().heapUsed;
      const started = Date.now();
      let count = 0;

      const printProgress = (pct) => {
        console.log(`[STREAM] Получено: ${count} (${pct}%)`);
      };

      const query = connection.query('SELECT * FROM big_data');
      const stream = query.stream();

      stream.on('data', () => {
        count += 1;
        if (count === 10000) printProgress(10);
        if (count === 50000) printProgress(50);
        if (count === 100000) printProgress(100);
      });

      stream.on('error', (err) => {
        connection.release();
        pool.end();
        reject(err);
      });

      stream.on('end', () => {
        const elapsed = ((Date.now() - started) / 1000).toFixed(1);
        console.log(`✔ Обработано за ${elapsed} сек`);
        console.log(`Пик памяти (прирост heap): ${memoryDelta(before)} МБ\n`);
        connection.release();
        pool.end();
        resolve();
      });
    });
  });
}

async function demoTransactions(pool) {
  console.log('=== Транзакция ===');
  // Успешная транзакция.
  let connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    console.log('Начало транзакции (успех)');
    await connection.query(
      'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
      ['Транзакция 1', config.group, 2, 4.1]
    );
    console.log('✔ INSERT 1 выполнен');
    await connection.query(
      'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
      ['Транзакция 2', config.group, 3, 3.9]
    );
    console.log('✔ INSERT 2 выполнен');
    await connection.commit();
    console.log('✔ COMMIT выполнен');
  } catch (err) {
    await connection.rollback();
    logError('Rollback', err);
  } finally {
    connection.release();
    console.log('Соединение возвращено в пул\n');
  }

  // Транзакция с откатом: второй INSERT — дубликат id=1.
  connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    console.log('Начало транзакции (откат)');
    await connection.query(
      'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
      ['В откате 1', config.group, 2, 4.0]
    );
    console.log('✔ INSERT 1 выполнен');
    await connection.query(
      'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
      ['В откате 2', config.group, 3, 4.1]
    );
    console.log('✔ INSERT 2 выполнен');
    await connection.query(
      'INSERT INTO students (id, name, group_name, course, grade) VALUES (1, ?, ?, ?, ?)',
      ['Дубликат', config.group, 2, 4.0]
    );
    console.log('✔ INSERT 3 выполнен');
    await connection.commit();
  } catch (err) {
    logError('✖ INSERT не выполнен', err);
    await connection.rollback();
    console.log('Rollback выполнен');
  } finally {
    connection.release();
    console.log('Соединение возвращено в пул\n');
  }
}

async function main() {
  const pool = createPool();
  try {
    await demoErrors(pool);
    demoPoolErrors();
    await generateBigData(pool);
    await demoStreamSelect();
    await demoFullSelect(pool);
    await demoTransactions(pool);
    console.log('Готово.');
  } finally {
    await pool.end().catch(() => {});
  }
}

main().catch((err) => {
  console.error('Критическая ошибка:', err);
  process.exit(1);
});
