'use strict';
const { connect, close, ensureIndexes } = require('../src/config/db');

async function main() {
  const db = await connect();
  await ensureIndexes(db);
  console.log('Migration/index ensure done');
  await close();
}

main().catch((e) => { console.error(e); process.exit(1); });
