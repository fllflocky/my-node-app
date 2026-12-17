'use strict';

/**
 * ЛР22 - Задание 5 (экспертный уровень)
 * REST API на Koa.js + MySQL с транзакциями, кэшем, миграциями и мониторингом.
 * Запуск: npm start
 */

const Koa = require('koa');
const bodyParser = require('koa-bodyparser');
const config = require('./config/env');
const { createPool } = require('./config/db');
const { run } = require('./migrations/migrate');
const dbMiddleware = require('./middleware/db');
const errorMiddleware = require('./middleware/errors');
const router = require('./routes');

async function main() {
  const pool = createPool();
  console.log(`[INFO] Пул MySQL создан (лимит: ${pool.pool.config.connectionLimit})`);

  const applied = await run('up');
  console.log(`[INFO] Миграции применены: ${applied}`);

  const app = new Koa();

  // Централизованная обработка ошибок — первым в цепочке.
  app.use(errorMiddleware());
  // Ограничение размера тела запроса.
  app.use(bodyParser({ enableTypes: ['json', 'form'], jsonLimit: '100kb', formLimit: '100kb' }));
  // Внедрение пула в ctx.db на раннем этапе.
  app.use(dbMiddleware(pool));
  // Маршруты.
  app.use(router.routes());
  app.use(router.allowedMethods());

  app.listen(config.portHttp, () => {
    console.log(`[INFO] Koa-сервер запущен на порту ${config.portHttp}`);
    console.log(`[INFO] Группа: ${config.group}`);
  });
}

main().catch((err) => {
  console.error('[ERROR] Не удалось запустить сервер:', err);
  process.exit(1);
});
