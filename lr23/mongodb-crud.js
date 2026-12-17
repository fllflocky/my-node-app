'use strict';

/**
 * ЛР23 - Задание 2 (средний уровень)
 * CRUD-операции над коллекцией students: insertOne/Many, find, update, delete, проекции.
 * Запуск: node mongodb-crud.js
 */

const config = require('./config/env');
const { connect, ensureIndexes, ensureValidator } = require('./config/mongo');

function fmt(doc) {
  return `{ _id: ${doc._id}, name: "${doc.name}", group: "${doc.group_name}", course: ${doc.course}, grade: ${doc.grade} }`;
}

async function main() {
  const { client, db } = await connect();
  try {
    await ensureValidator(db);
    const students = db.collection('students');
    const createdIndexes = await ensureIndexes(db);
    if (createdIndexes.length) console.log(`Индексы созданы: ${createdIndexes.join(', ')}`);
    await students.deleteMany({});

    console.log(`=== Коллекция students (группа ${config.group}) ===\n`);

    console.log('--- INSERT ---');
    const one = await students.insertOne({
      name: 'Шингель Милана',
      group_name: config.group,
      course: 2,
      grade: 4.5,
      email: `milana@example.com`,
      created_at: new Date(),
    });
    console.log(`✔ Вставлен: insertedId=${one.insertedId}`);

    const many = await students.insertMany([
      { name: 'Иван Иванов', group_name: config.group, course: 2, grade: 3.8, email: 'ivan@example.com', created_at: new Date() },
      { name: 'Мария Петрова', group_name: config.group, course: 3, grade: 4.2, email: 'maria@example.com', created_at: new Date() },
      { name: 'Петр Сидоров', group_name: 'ББМО-02-23', course: 1, grade: 4.9, email: 'petr@example.com', created_at: new Date() },
    ]);
    console.log(`✔ Вставлено ${many.insertedCount} документа: insertedIds=${JSON.stringify(many.insertedIds)}\n`);

    console.log('--- SELECT ---');
    const all = await students.find({}).toArray();
    console.log(`Все документы (${all.length}):`);
    for (const doc of all) console.log(`  ${fmt(doc)}`);

    const byGroup = await students.find({ group_name: config.group }).toArray();
    console.log(`\nС фильтром по группе ${config.group} (${byGroup.length}):`);
    for (const doc of byGroup) console.log(`  ${fmt(doc)}`);

    const sorted = await students.find({}).sort({ grade: -1 }).toArray();
    console.log('\nС сортировкой по grade ( DESC):');
    for (const doc of sorted) console.log(`  ${fmt(doc)}`);

    const page = await students.find({}).sort({ _id: 1 }).skip(2).limit(2).toArray();
    console.log('\nПагинация (limit 2, skip 2):');
    for (const doc of page) console.log(`  ${fmt(doc)}`);

    const first = await students.findOne({ _id: one.insertedId });
    console.log(`\nfindOne по _id: ${fmt(first)}`);
    console.log('Важно: toArray() загружает всю выборку в память — опасно для больших данных!\n');

    console.log('--- UPDATE ---');
    const u1 = await students.updateOne({ _id: one.insertedId }, { $set: { grade: 4.7 } });
    console.log(`✔ updateOne ($set): matchedCount=${u1.matchedCount}, modifiedCount=${u1.modifiedCount}`);

    const u2 = await students.updateOne(
      { _id: one.insertedId },
      { $inc: { course: 1 }, $push: { skills: 'Node.js' } }
    );
    console.log(`✔ updateOne ($inc, $push): matchedCount=${u2.matchedCount}, modifiedCount=${u2.modifiedCount}`);

    await students.updateOne({ _id: one.insertedId }, { $set: { note: 'временная заметка' } });
    const u3 = await students.updateOne({ _id: one.insertedId }, { $unset: { note: '' } });
    console.log(`✔ updateOne ($unset): matchedCount=${u3.matchedCount}, modifiedCount=${u3.modifiedCount}`);

    const u4 = await students.updateMany({ group_name: config.group }, { $inc: { course: 1 } });
    console.log(`✔ updateMany (group=${config.group}, $inc course+1): matchedCount=${u4.matchedCount}, modifiedCount=${u4.modifiedCount}\n`);

    console.log('--- DELETE ---');
    const d1 = await students.deleteOne({ _id: one.insertedId });
    console.log(`✔ deleteOne: deletedCount=${d1.deletedCount}`);
    const d2 = await students.deleteMany({ grade: { $lt: 4 } });
    console.log(`✔ deleteMany (grade < 4): deletedCount=${d2.deletedCount}\n`);

    console.log('--- ПРОЕКЦИЯ ---');
    const projected = await students.find({}, { projection: { name: 1, grade: 1, _id: 0 } }).toArray();
    console.log('С проекцией (только name, grade):');
    for (const doc of projected) console.log(`  { name: "${doc.name}", grade: ${doc.grade} }`);
    console.log('Меньше полей — меньше сетевой трафик по сравнению с полной выборкой.');

    console.log('\nГотово.');
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error('Критическая ошибка:', err);
  process.exit(1);
});
