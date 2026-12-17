'use strict';

/**
 * ЛР22 - Задание 2 (средний уровень)
 * Создание таблицы students и CRUD-операции через пул.
 * Запуск: node mysql-crud.js
 */

const { createPool } = require('./config/db');
const config = require('./config/env');

const CREATE_TABLE = `
CREATE TABLE IF NOT EXISTS students (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  group_name VARCHAR(20) NOT NULL,
  course INT NOT NULL,
  grade DECIMAL(3,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`;

function fmt(row) {
  return `id=${row.id}, name=${row.name}, group=${row.group_name}, course=${row.course}, grade=${row.grade}`;
}

async function main() {
  const pool = createPool();
  try {
    console.log('=== Создание таблицы ===');
    await pool.query(CREATE_TABLE);
    await pool.query('DELETE FROM students');
    await pool.query('ALTER TABLE students AUTO_INCREMENT = 1');
    console.log('✔ Таблица students создана (InnoDB, utf8mb4)\n');

    console.log('=== INSERT ===');
    const [one] = await pool.query(
      'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
      ['Шингель Милана', config.group, 2, 4.5]
    );
    console.log(`✔ Вставлен студент: id=${one.insertId}, affectedRows=${one.affectedRows}`);

    const [many] = await pool.query(
      'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?), (?, ?, ?, ?), (?, ?, ?, ?)',
      [
        ['Иван', config.group, 2, 3.8],
        ['Мария', config.group, 3, 4.2],
        ['Петр', config.group, 1, 4.9],
      ].flat()
    );
    console.log(`✔ Вставлено 3 студента: affectedRows=${many.affectedRows}\n`);

    console.log('=== SELECT ===');
    const [all] = await pool.query('SELECT * FROM students ORDER BY id');
    console.log('Все студенты:');
    for (const row of all) console.log(`  ${fmt(row)}`);

    const [byGroup] = await pool.query(
      'SELECT id, name, grade FROM students WHERE group_name = ? ORDER BY grade DESC',
      [config.group]
    );
    console.log(`\nСтуденты группы ${config.group} (сортировка по grade):`);
    for (const row of byGroup) console.log(`  id=${row.id}, name=${row.name}, grade=${row.grade}`);

    const [page] = await pool.query(
      'SELECT id, name FROM students ORDER BY id LIMIT ? OFFSET ?',
      [2, 1]
    );
    console.log('\nПагинация (LIMIT 2 OFFSET 1):');
    for (const row of page) console.log(`  id=${row.id}, name=${row.name}`);
    console.log('');

    console.log('=== UPDATE ===');
    const [upd] = await pool.query(
      'UPDATE students SET grade = ? WHERE id = ?',
      [4.7, 1]
    );
    console.log(`✔ Обновлён студент id=1: affectedRows=${upd.affectedRows}, changedRows=${upd.changedRows}`);
    const [updSame] = await pool.query(
      'UPDATE students SET grade = ? WHERE id = ?',
      [4.7, 1]
    );
    console.log(`✔ Повторное обновление: affectedRows=${updSame.affectedRows}, changedRows=${updSame.changedRows}\n`);

    console.log('=== DELETE ===');
    const [del] = await pool.query('DELETE FROM students WHERE id = ?', [4]);
    console.log(`✔ Удалён студент id=4: affectedRows=${del.affectedRows}`);
    const [delAll] = await pool.query('DELETE FROM students WHERE group_name = ?', [config.group]);
    console.log(`✔ Удалены все студенты группы ${config.group}: affectedRows=${delAll.affectedRows} (осторожно!)\n`);

    console.log('=== Защита от SQL-инъекции ===');
    const injection = "'; DROP TABLE students; --";
    console.log(`Попытка инъекции: "${injection}"`);
    console.log(`Опасная конкатенация: SELECT * FROM students WHERE name = '${injection}'`);
    const [safe] = await pool.query('SELECT id, name FROM students WHERE name = ?', [injection]);
    console.log(`✔ Параметризованный запрос безопасен: найдено=${safe.length}`);
    console.log('✖ Конкатенация привела бы к удалению таблицы\n');

    console.log('Готово. Все запросы к данным — через плейсхолдеры ?.');
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Критическая ошибка:', err);
  process.exit(1);
});
