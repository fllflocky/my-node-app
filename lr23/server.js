'use strict';

/**
 * ЛР23 - Задание 5 (экспертный уровень)
 * REST API на Koa.js + MongoDB: DAO, транзакции, агрегации, Change Streams + WebSocket,
 * кэш TTL 60 с, метрики, валидация JSON Schema, логирование.
 * Запуск: npm start
 */

const Koa = require('koa');
const bodyParser = require('koa-bodyparser');
const { WebSocketServer } = require('ws');
const config = require('./config/env');
const { connect, ensureValidator, ensureIndexes } = require('./config/mongo');
const dbMiddleware = require('./middleware/db');
const { loggerMiddleware } = require('./middleware/logger');
const errorMiddleware = require('./middleware/errors');
const router = require('./routes');
const { startChangeStream } = require('./streams/changeStream');

const GROUPS = [
  { name: config.group, curator: 'Иванов И.И.' },
  { name: 'ББМО-02-23', curator: 'Петров П.П.' },
  { name: 'ББМО-03-23', curator: 'Сидоров С.С.' },
];

async function seedGroups(db) {
  for (const group of GROUPS) {
    await db.collection('groups').updateOne(
      { name: group.name },
      { $setOnInsert: { ...group, created_at: new Date() } },
      { upsert: true }
    );
  }
}

async function main() {
  const { client, db } = await connect();
  console.log(`[INFO] MongoDB подключена: ${db.databaseName}`);

  await ensureValidator(db);
  const created = await ensureIndexes(db);
  console.log(`[INFO] Индексы созданы: ${[...created, 'group_name_1', 'group_name_1_grade_-1', 'email_1', 'name_text'].join(', ')}`);
  await seedGroups(db);

  const wss = new WebSocketServer({ port: config.wsPort });
  wss.on('connection', () => console.log('[WS] Подключен'));
  console.log(`[INFO] WebSocket на порту ${config.wsPort}`);

  const stream = startChangeStream(db, wss);

  const app = new Koa();
  app.use(errorMiddleware());
  app.use(bodyParser({ enableTypes: ['json', 'form'], jsonLimit: '1mb', formLimit: '1mb' }));
  app.use(loggerMiddleware());
  app.use(dbMiddleware(client, db));
  app.use(router.routes());
  app.use(router.allowedMethods());

  const server = app.listen(config.port, () => {
    console.log(`[INFO] Koa-сервер на порту ${config.port}`);
    console.log(`[INFO] Группа: ${config.group}`);
  });

  const shutdown = async () => {
    console.log('\n[INFO] Завершение...');
    server.close();
    await stream.close().catch(() => {});
    for (const ws of wss.clients) ws.close();
    wss.close();
    await client.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[ERROR] Не удалось запустить сервер:', err);
  process.exit(1);
});
