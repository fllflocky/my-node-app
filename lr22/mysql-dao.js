'use strict';

/**
 * ЛР22 - Задание 4 (сложный уровень)
 * Демонстрация StudentDAO: валидация, пагинация, фильтры, поиск, статистика.
 * Запуск: node mysql-dao.js
 */

const { createPool } = require('./config/db');
const config = require('./config/env');
const StudentDAO = require('./models/StudentDAO');

const NAMES = ['Иван', 'Мария', 'Петр', 'Анна', 'Дмитрий', 'Ольга', 'Сергей', 'Елена', 'Алексей', 'Наталья'];
const SURNAMES = ['Иванов', 'Петрова', 'Сидоров', 'Кузнецова', 'Смирнов', 'Попова', 'Васильев', 'Новикова'];
const GROUPS = [config.group, 'ББМО-02-23', 'ББМО-03-23'];
const GROUP_COUNTS = [40, 35, 25];

function seedRows(pool) {
  const rows = [];
  let id = 1;
  for (let g = 0; g < GROUPS.length; g++) {
    for (let i = 0; i < GROUP_COUNTS[g]; i++) {
      const name = `${NAMES[(id - 1) % NAMES.length]} ${SURNAMES[(id - 1) % SURNAMES.length]}`;
      const course = 1 + ((id - 1) % 4);
      const grade = Math.round((2.5 + ((id * 7) % 26) / 10) * 10) / 10;
      rows.push([name, GROUPS[g], course, grade]);
      id++;
    }
  }
  return rows;
}

async function seed(pool, dao) {
  await dao.ensureTable();
  await pool.query('DELETE FROM students');
  await pool.query('ALTER TABLE students AUTO_INCREMENT = 1');
  const rows = seedRows(pool);
  const chunkSize = 50;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const values = chunk.flat();
    const placeholders = chunk.map(() => '(?, ?, ?, ?)').join(', ');
    await pool.query(
      `INSERT INTO students (name, group_name, course, grade) VALUES ${placeholders}`,
      values
    );
  }
}

function printRows(rows) {
  for (const row of rows) {
    console.log(`  id=${row.id}, name=${row.name}, group=${row.group_name}, grade=${row.grade}`);
  }
}

async function main() {
  const pool = createPool();
  const dao = new StudentDAO(pool);
  try {
    await seed(pool, dao);
    console.log(`=== StudentDAO (группа ${config.group}) ===\n`);

    console.log('--- Создание с валидацией ---');
    const created = await dao.create({ name: 'Новый Студент', group_name: config.group, course: 2, grade: 4.8 });
    console.log(`✔ Создан: id=${created.id}, name=${created.name}`);
    for (const bad of [
      { name: 'Я', group_name: config.group, course: 2, grade: 4.0 },
      { name: 'Тест', group_name: 'BBMO-01-23', course: 2, grade: 4.0 },
    ]) {
      try {
        await dao.create(bad);
      } catch (err) {
        console.log(`✖ Ошибка: ${err.message}`);
      }
    }
    console.log('');

    console.log('--- Пагинация ---');
    const page = await dao.findAll({ limit: 5, offset: 0 });
    console.log('findAll({ limit: 5, offset: 0 }):');
    console.log(`  Всего: ${page.total}, Страница: ${page.page}/${page.pages}`);
    printRows(page.data.slice(0, 3));
    console.log('  ...\n');

    console.log('--- Фильтры ---');
    const byGroupCourse = await dao.findAll({ group_name: config.group, course: 2 });
    console.log(`findAll({ group_name: '${config.group}', course: 2 }):`);
    console.log(`  Найдено: ${byGroupCourse.total} студентов\n`);

    const byGrade = await dao.findAll({ grade_min: 4.0, grade_max: 5.0 });
    console.log('findAll({ grade_min: 4.0, grade_max: 5.0 }):');
    console.log(`  Найдено: ${byGrade.total} студентов\n`);

    console.log('--- Поиск ---');
    const found = await dao.search('Иван');
    console.log("search('Иван'):");
    console.log(`  Найдено: ${found.length} студента`);
    printRows(found.slice(0, 3));
    console.log('');

    console.log('--- Статистика ---');
    const stats = await dao.getStats();
    console.log(`Всего студентов:       ${stats.total}`);
    console.log(`Средний балл:          ${stats.averageGrade}`);
    console.log(`Минимальная оценка:    ${stats.minGrade}`);
    console.log(`Максимальная оценка:   ${stats.maxGrade}`);
    console.log('\nПо группам:');
    for (const [name, count] of stats.byGroup) console.log(`  ${name}: ${count}`);
    console.log('\nПо курсам:');
    for (const [course, count] of stats.byCourse) console.log(`  ${course} курс: ${count}`);
    console.log('\nГотово.');
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Критическая ошибка:', err);
  process.exit(1);
});
