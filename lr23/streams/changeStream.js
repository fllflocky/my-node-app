'use strict';

const config = require('../config/env');

/**
 * Change Stream по коллекции students: события в консоль и WebSocket-клиентам.
 */
function startChangeStream(db, wss) {
  const stream = db.collection('students').watch({ fullDocument: 'updateLookup' });
  console.log('[INFO] Change Stream запущен');

  (async () => {
    try {
      for await (const change of stream) {
        const event = {
          operationType: change.operationType,
          documentKey: change.documentKey,
          fullDocument: change.fullDocument || null,
          group: config.group,
        };
        console.log(`[CHANGE] [${config.group}] ${change.operationType}: ${JSON.stringify(change.fullDocument || change.documentKey)}`);
        for (const client of wss.clients) {
          if (client.readyState === 1) client.send(JSON.stringify(event));
        }
      }
    } catch (err) {
      if (err.message && /closed|interrupted/i.test(err.message)) return;
      console.error('[CHANGE STREAM ERROR]', err.message);
    }
  })();

  return stream;
}

module.exports = { startChangeStream };
