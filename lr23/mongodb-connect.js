'use strict';

/**
 * ЛР23 - Задание 1 (базовый уровень)
 * Подключение к MongoDB через MongoClient, информация о сервере, heartbeat.
 * Запуск: node mongodb-connect.js
 * Ошибка подключения: node mongodb-connect.js --wrong-uri
 */

const config = require('./config/env');
const { createClient, connect } = require('./config/mongo');

function stamp() {
  return new Date().toISOString();
}

async function demoSingleConnection() {
  console.log('=== Одиночное подключение ===');
  const { client, db } = await connect();
  try {
    const ping = await db.command({ ping: 1 });
    console.log('✔ Подключение установлено (ping ok:', ping.ok, ')');
    console.log('Одиночное подключение: каждый вызов connect() создаёт новый клиент и пул');
  } finally {
    await client.close();
    console.log('✖ Соединение закрыто\n');
  }
}

async function demoMongoClient() {
  console.log('=== Подключение через MongoClient ===');
  const client = createClient();
  let heartbeats = 0;

  client.on('serverHeartbeatSucceeded', () => {
    heartbeats += 1;
    console.log(`[HEARTBEAT] Успешно: ${stamp()}`);
  });
  client.on('serverHeartbeatFailed', (event) => {
    console.log(`[HEARTBEAT] Ошибка: ${stamp()} — ${event.failure || 'нет деталей'}`);
  });

  await client.connect();
  try {
    // client.db() — легковесная операция, реального соединения не открывает.
    const db = client.db(config.dbName);
    const ping = await db.command({ ping: 1 });
    const [, user] = config.uri.match(/\/\/([^:]+):/u) || [];
    console.log('✔ Подключение установлено');
    console.log('Версия MongoDB:', (await db.admin().command({ buildInfo: 1 })).version);
    console.log('База данных:', db.databaseName);
    console.log('Пользователь:', decodeURIComponent(user || 'student'));
    console.log('Ping:', ping.ok);

    console.log('\n=== Информация о сервере ===');
    const { databases } = await db.admin().listDatabases();
    console.log('Список БД:');
    for (const item of databases) console.log(`  - ${item.name}`);

    const collections = await db.listCollections().toArray();
    console.log(`\nКоллекции в ${db.databaseName}:`);
    if (!collections.length) console.log('  (пусто — БД создана лениво)');
    for (const item of collections) console.log(`  - ${item.name}`);

    console.log('\n=== Heartbeat ===');
    console.log('Ожидаем события heartbeat (интервал 3 с)...');
    const started = Date.now();
    while (heartbeats < 2 && Date.now() - started < 12000) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    console.log(heartbeats >= 2 ? '✔ Соединение стабильно' : '(!) Событий heartbeat недостаточно');
    console.log(`Всего успешных heartbeat: ${heartbeats}\n`);
  } finally {
    await client.close();
    console.log('✖ Соединение закрыто');
  }
}

async function demoWrongUri() {
  console.log('=== Ошибка подключения (неверный URI) ===');
  const uri = config.uri.replace(/(\/\/[^:]+:)[^@]+(@)/u, '$1wrong_password$2');
  console.log(`URI: ${uri.replace(/:[^:@]+@/, ':***@')}`);
  try {
    const client = createClient({ uri });
    await client.connect();
    console.log('(!) Неожиданно: подключение удалось');
    await client.close();
  } catch (err) {
    console.log(`✖ ${err.name}: ${err.message.split('\n')[0]}`);
    console.log(`Код ошибки: ${err.code || '—'} (аутентификация)`);
  }
}

async function main() {
  console.log(`URI: ${config.uri.replace(/:[^:@]+@/, ':***@')}\n`);
  if (process.argv.includes('--wrong-uri')) {
    await demoWrongUri();
    return;
  }
  await demoSingleConnection();
  await demoMongoClient();
}

main().catch((err) => {
  console.error('Критическая ошибка:', err);
  process.exit(1);
});
