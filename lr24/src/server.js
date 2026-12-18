'use strict';

const http = require('http');
const WebSocket = require('ws');
const config = require('./config/env');
const { connect, ensureIndexes, close } = require('./config/db');
const { createApp } = require('./app');

async function main() {
  const db = await connect();
  await ensureIndexes(db);
  console.log('[INFO] MongoDB подключена');
  console.log(`[INFO] БД: ${config.dbName}`);

  const app = createApp();
  const server = http.createServer(app.callback());

  // WebSocket уведомления
  const wss = new WebSocket.Server({ server, path: '/ws' });
  function broadcast(payload) {
    const msg = JSON.stringify(payload);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(msg);
    }
  }
  app.on('user:changed', (payload) => {
    broadcast({ event: 'user:changed', at: new Date().toISOString(), ...payload });
  });
  wss.on('connection', (ws) => {
    ws.send(JSON.stringify({ event: 'connected', message: 'WebSocket подключён', group: config.group }));
  });

  server.listen(config.port, () => {
    console.log(`[INFO] Koa-сервер на порту ${config.port}`);
    console.log(`[INFO] Группа: ${config.group}`);
    console.log(`[INFO] Swagger: http://localhost:${config.port}/api-docs`);
    console.log(`[INFO] Metrics: http://localhost:${config.port}/metrics`);
    console.log(`[INFO] Health: http://localhost:${config.port}/health`);
  });

  const shutdown = async (signal) => {
    console.log(`[INFO] Остановка (${signal})...`);
    for (const client of wss.clients) client.close();
    wss.close();
    server.close();
    await close();
    process.exit(0);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[FATAL]', err);
    process.exit(1);
  });
}

module.exports = { main };
