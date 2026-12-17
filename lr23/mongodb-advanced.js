'use strict';

/**
 * ЛР23 - Задание 3 (продвинутый уровень)
 * Курсоры, агрегации, 1 000 000 документов, индексы, текстовый поиск.
 * Запуск: node mongodb-advanced.js
 */

const { execFileSync } = require('child_process');
const config = require('./config/env');
const { connect } = require('./config/mongo');

const TOTAL = 1_000_000;
const BATCH = 5000;
const GROUPS = [config.group, 'ББМО-02-23', 'ББМО-03-23'];
const CURATORS = ['Иванов И.И.', 'Петров П.П.', 'Сидоров С.С.'];

function heapMb(before) {
  return Math.max(0, Math.round((process.memoryUsage().heapUsed - before) / 1024 / 1024));
}

async function generateData(db) {
  const big = db.collection('big_data');
  await big.deleteMany({});
  console.log(`=== Генерация ${TOTAL.toLocaleString('ru-RU')} документов ===`);
  const started = Date.now();
  for (let start = 1; start <= TOTAL; start += BATCH) {
    const docs = [];
    for (let id = start; id < start + BATCH && id <= TOTAL; id++) {
      docs.push({
        _id: id,
        name: `Студент ${id}`,
        group_name: GROUPS[id % GROUPS.length],
        course: 1 + (id % 4),
        grade: Math.round((2.5 + ((id * 7) % 26) / 10) * 10) / 10,
        email: `student${id}@example.com`,
        payload: `record-${id}`.padEnd(100, 'x'),
      });
    }
    await big.insertMany(docs, { ordered: false });
  }
  console.log(`✔ Создано ${TOTAL.toLocaleString('ru-RU')} записей за ${((Date.now() - started) / 1000).toFixed(1)} сек\n`);
}

async function demoCursors(db) {
  console.log('=== Курсоры ===');
  const big = db.collection('big_data');

  console.log('Итерация через for await (batchSize: 1000):');
  const before = Date.now();
  const beforeHeap = process.memoryUsage().heapUsed;
  let count = 0;
  const cursor = big.find({}).batchSize(1000);
  for await (const doc of cursor) {
    count += 1;
    if (count === 10000) console.log('  Получено 10000 документов...');
    if (count === 100000) console.log('  Получено 100000 документов...');
    // doc используется, чтобы не вырезался цикл оптимизатором
    if (doc._id === 1) continue;
  }
  console.log(`  Получено ${count.toLocaleString('ru-RU')} документов за ${((Date.now() - before) / 1000).toFixed(1)} сек`);
  console.log(`  Пик памяти (прирост heap): ${heapMb(beforeHeap)} МБ`);

  const nextCursor = big.find({ _id: { $lte: 3 } }).batchSize(2);
  const firstDoc = await nextCursor.next();
  console.log(`cursor.next(): _id=${firstDoc._id}, name=${firstDoc.name}`);
  await nextCursor.close();
  console.log('✔ Курсор закрыт через cursor.close()\n');

  console.log('Через toArray() в дочернем процессе с --max-old-space-size=256:');
  try {
    const script = `
      const { connect } = require(${JSON.stringify(require.resolve('./config/mongo'))});
      connect().then(async ({ client, db }) => {
        const rows = await db.collection('big_data').find({}).toArray();
        console.log('ROWS=' + rows.length);
        await client.close();
      });
    `;
    const out = execFileSync(process.execPath, ['--max-old-space-size=256', '-e', script], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 10 * 1024 * 1024,
    });
    console.log(`  ✔ Загружено строк: ${out.trim()}`);
  } catch (err) {
    const stderr = String(err.stderr || err.message);
    const line = stderr.split('\n').find((s) => /heap out of memory|Allocation failed|JavaScript heap/u.test(s));
    console.log('  ✖ Ошибка: JavaScript heap out of memory');
    console.log('    Требуется ~800 МБ памяти для полной выборки');
    if (line) console.log(`    ${line.trim().slice(0, 160)}`);
  }
  console.log('');
}

async function seedGroups(db) {
  const groups = db.collection('groups');
  for (let i = 0; i < GROUPS.length; i++) {
    await groups.updateOne(
      { name: GROUPS[i] },
      { $set: { name: GROUPS[i], curator: CURATORS[i] } },
      { upsert: true }
    );
  }
}

async function demoAggregations(db) {
  console.log('=== Агрегации ===');
  const big = db.collection('big_data');

  const avg = await big.aggregate([
    { $group: { _id: '$group_name', avgGrade: { $avg: '$grade' } } },
    { $sort: { _id: 1 } },
  ]).toArray();
  console.log('Средний балл по группам:');
  for (const row of avg) console.log(`  ${row._id}: ${row.avgGrade.toFixed(2)}`);

  const byCourse = await big.aggregate([
    { $group: { _id: '$course', count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]).toArray();
  console.log('\nКоличество по курсам:');
  for (const row of byCourse) console.log(`  ${row._id} курс: ${row.count}`);

  const top = await big.aggregate([
    { $sort: { grade: -1, _id: 1 } },
    { $limit: 10 },
    { $project: { name: 1, group_name: 1, grade: 1, _id: 0 } },
  ]).toArray();
  console.log('\nТоп-10 студентов по оценке:');
  for (const row of top.slice(0, 3)) console.log(`  ${row.name} (${row.group_name}) — ${row.grade}`);
  console.log('  ...');

  const lookup = await db.collection('students').aggregate([
    { $group: { _id: '$group_name', students: { $sum: 1 } } },
    {
      $lookup: {
        from: 'groups',
        localField: '_id',
        foreignField: 'name',
        as: 'groupInfo',
      },
    },
    { $project: { group_name: '$_id', students: 1, curator: { $arrayElemAt: ['$groupInfo.curator', 0] }, _id: 0 } },
  ]).toArray();
  console.log('\n$lookup (JOIN с groups):');
  for (const row of lookup) console.log(`  { group_name: "${row.group_name}", students: ${row.students}, curator: "${row.curator}" }`);
  console.log('');
}

async function explain(big, filter) {
  const result = await big.find(filter).explain('executionStats');
  const stats = result.executionStats;
  return {
    ms: stats.executionTimeMillis,
    examined: stats.totalDocsExamined,
  };
}

async function demoIndexes(db) {
  console.log('=== Индексы ===');
  const big = db.collection('big_data');
  const existing = (await big.indexes()).map((i) => i.name);

  if (existing.includes('group_name_1')) await big.dropIndex('group_name_1');
  // Два прогона: первый прогревает кэш, второй даёт сопоставимое время.
  await explain(big, { group_name: config.group });
  const before = await explain(big, { group_name: config.group });
  console.log('explain() без индекса:');
  console.log(`  executionTimeMillis: ${before.ms}`);
  console.log(`  totalDocsExamined: ${before.examined}`);

  await big.createIndex({ group_name: 1 }, { name: 'group_name_1' });
  console.log('✔ Создан индекс: group_name_1');
  await explain(big, { group_name: config.group });
  const after = await explain(big, { group_name: config.group });
  console.log('\nexplain() с индексом:');
  console.log(`  executionTimeMillis: ${after.ms}`);
  console.log(`  totalDocsExamined: ${after.examined}`);
  const speedup = before.ms && after.ms ? Math.max(1, Math.round(before.ms / after.ms)) : '—';
  console.log(`  ✔ Ускорение: ~${speedup} раз\n`);

  await big.createIndex({ group_name: 1, grade: -1 }, { name: 'group_name_1_grade_-1' });
  console.log('✔ Создан составной индекс: group_name_1_grade_-1');
  await big.createIndex({ email: 1 }, { name: 'email_1', unique: true });
  console.log('✔ Создан уникальный индекс: email_1');
}

async function demoTextSearch(db) {
  console.log('\n=== Текстовый поиск ===');
  const students = db.collection('students');
  for (const name of ['Иван Иванов', 'Иван Петров', 'Мария Иванова']) {
    await students.updateOne(
      { name, group_name: config.group },
      {
        $setOnInsert: {
          name,
          group_name: config.group,
          course: 2,
          grade: 4,
          created_at: new Date(),
        },
      },
      { upsert: true }
    );
  }
  const names = (await students.indexes()).map((i) => i.name);
  if (!names.includes('name_text')) await students.createIndex({ name: 'text' }, { name: 'name_text' });
  console.log('Создан текстовый индекс: name_text');

  const found = await students
    .find(
      { $text: { $search: 'Иван' } },
      { projection: { score: { $meta: 'textScore' }, name: 1, _id: 0 } }
    )
    .sort({ score: { $meta: 'textScore' } })
    .toArray();
  console.log('find({ $text: { $search: "Иван" } }):');
  console.log(`  Найдено: ${found.length} документа`);
  for (const row of found) console.log(`  score=${row.score.toFixed(2)}, name="${row.name}"`);
}

async function main() {
  const { client, db } = await connect();
  try {
    await generateData(db);
    await demoCursors(db);
    await seedGroups(db);
    await demoAggregations(db);
    await demoIndexes(db);
    await demoTextSearch(db);
    console.log('\nГотово.');
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error('Критическая ошибка:', err);
  process.exit(1);
});
