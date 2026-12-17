'use strict';

/**
 * ЛР23 - Задание 4 (сложный уровень)
 * Реплика-сет, транзакции через сессию, Change Streams, Read Preference.
 * Запуск: node mongodb-transactions.js
 */

const config = require('./config/env');
const { connect, ensureIndexes, ensureValidator } = require('./config/mongo');

function fmt(doc) {
  return doc ? `{ _id: ${doc._id}, name: "${doc.name}", grade: ${doc.grade} }` : 'нет';
}

async function showReplicaSet(db) {
  console.log('=== Реплика-сет ===');
  try {
    const status = await db.admin().command({ replSetGetStatus: 1 });
    const primary = status.members.find((m) => m.stateStr === 'PRIMARY');
    const secondaries = status.members.filter((m) => m.stateStr === 'SECONDARY');
    console.log(`✔ Реплика-сет: ${status.set}`);
    console.log(`✔ Primary: ${primary ? primary.name : 'нет'}`);
    console.log(`✔ Вторичные: ${secondaries.length ? secondaries.map((m) => m.name).join(', ') : 'нет (один узел)'}`);
    if (!primary) console.log('(!) Primary не выбран — транзакции могут быть недоступны');
  } catch (err) {
    console.log(`(!) replSetGetStatus: ${err.message.split('\n')[0]}`);
  }
  console.log('');
}

async function demoSuccessTransaction(db) {
  console.log('=== Транзакция (успех) ===');
  const students = db.collection('students');
  const session = db.client.startSession();
  try {
    session.startTransaction();
    console.log('[SESSION] Начало');
    console.log('[BEGIN] Транзакция начата');

    const r1 = await students.insertOne(
      { name: 'Транзакция Иван', group_name: config.group, course: 2, grade: 4.1, email: 'tx1@example.com', created_at: new Date() },
      { session }
    );
    console.log(`[INSERT] Студент 1: ${r1.insertedId}`);
    const r2 = await students.insertOne(
      { name: 'Транзакция Мария', group_name: config.group, course: 3, grade: 3.9, email: 'tx2@example.com', created_at: new Date() },
      { session }
    );
    console.log(`[INSERT] Студент 2: ${r2.insertedId}`);
    const upd = await students.updateOne({ _id: r1.insertedId }, { $set: { grade: 4.8 } }, { session });
    console.log(`[UPDATE] Студент 1: grade=4.8, modifiedCount=${upd.modifiedCount}`);

    await session.commitTransaction();
    console.log('[COMMIT] Транзакция зафиксирована');
    console.log(`✔ Данные сохранены: ${fmt(await students.findOne({ _id: r1.insertedId }))}\n`);
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
    console.log('[SESSION] Закрыта в finally\n');
  }
}

async function demoAbortTransaction(db) {
  console.log('=== Транзакция (откат) ===');
  const students = db.collection('students');
  const before = await students.countDocuments({});
  const session = db.client.startSession();
  try {
    session.startTransaction();
    console.log('[BEGIN] Транзакция начата');
    const inserted = await students.insertOne(
      { name: 'Петр Откат', group_name: config.group, course: 2, grade: 4.0, email: 'rollback@example.com', created_at: new Date() },
      { session }
    );
    console.log(`[INSERT] Студент 3: ${inserted.insertedId}`);
    try {
      await students.insertOne(
        { name: 'Дубликат', group_name: config.group, course: 2, grade: 4.0, email: 'rollback@example.com', created_at: new Date() },
        { session }
      );
      console.log('(!) Дубликат не вызвал ошибку');
    } catch (err) {
      console.log(`✖ INSERT не выполнен: ${err.code || err.name} — дубликат email`);
      throw err;
    }
  } catch (err) {
    await session.abortTransaction();
    console.log('[ABORT] Транзакция отменена');
  } finally {
    session.endSession();
    console.log('[SESSION] Закрыта в finally');
  }
  const after = await students.countDocuments({});
  console.log(`✔ Данные не сохранены: Петр не добавлен. Было ${before}, стало ${after}\n`);
}

async function demoChangeStream(db) {
  console.log('=== Change Streams ===');
  const students = db.collection('students');
  const stream = students.watch({ fullDocument: 'updateLookup' });
  console.log('[WATCH] Отслеживание коллекции students');

  const events = [];
  const consuming = (async () => {
    for await (const change of stream) {
      events.push(change);
      console.log(`[CHANGE] ${change.operationType}: ${JSON.stringify(change.fullDocument || change.documentKey)}`);
      if (events.length >= 3) break;
    }
  })();

  await students.insertOne({
    name: 'Анна Change',
    group_name: config.group,
    course: 2,
    grade: 4.4,
    email: 'change@example.com',
    created_at: new Date(),
  });
  await students.updateOne({ name: 'Анна Change' }, { $set: { grade: 5.0 } });
  await students.deleteOne({ name: 'Анна Change' });

  await Promise.race([
    consuming,
    new Promise((resolve) => setTimeout(() => resolve(), 10000)),
  ]);
  await stream.close();
  console.log(`[WATCH] Stream закрыт. Событий получено: ${events.length}\n`);
}

async function demoReadPreference(db) {
  console.log('=== Read Preference ===');
  const students = db.collection('students');
  let hasSecondary = false;
  try {
    const status = await db.admin().command({ replSetGetStatus: 1 });
    hasSecondary = status.members.some((m) => m.stateStr === 'SECONDARY');
  } catch (err) {
    // старый MongoDB без replSetGetStatus — считаем, что вторичных нет
  }
  for (const mode of ['primary', 'primaryPreferred', 'secondary', 'secondaryPreferred', 'nearest']) {
    if (mode === 'secondary' && !hasSecondary) {
      console.log(`${mode.padEnd(20)} нет вторичных узлов — пропуск`);
      continue;
    }
    const started = Date.now();
    try {
      await students.find({}, { readPreference: mode }).limit(1).toArray();
      console.log(`${mode.padEnd(20)} ${Date.now() - started} мс`);
    } catch (err) {
      console.log(`${mode.padEnd(20)} ошибка: ${err.message.split('\n')[0]}`);
    }
  }
  console.log('');
}

async function main() {
  const { client, db } = await connect();
  try {
    await ensureValidator(db);
    await ensureIndexes(db);
    // Демо должно быть повторяемым: убираем документы прошлых запусков.
    await db.collection('students').deleteMany({
      email: { $in: ['tx1@example.com', 'tx2@example.com', 'rollback@example.com', 'change@example.com'] },
    });
    await showReplicaSet(db);
    await demoSuccessTransaction(db);
    await demoAbortTransaction(db);
    await demoChangeStream(db);
    await demoReadPreference(db);
    console.log('Готово.');
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error('Критическая ошибка:', err);
  process.exit(1);
});
