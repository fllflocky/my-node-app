'use strict';
const { connect, close } = require('../src/config/db');
const { createUser } = require('../src/services/userService');

async function main() {
  const db = await connect();
  const users = [
    { name: 'Иван Иванов', email: 'ivan@example.com', group_name: 'ББМО-01-23', age: 20, course: 2, password: 'secret123', role: 'admin' },
    { name: 'Мария Петрова', email: 'maria@example.com', group_name: 'ББМО-01-23', age: 21, course: 3, password: 'secret123', role: 'user' },
  ];
  for (const u of users) {
    try { await createUser(db, u); console.log('created', u.email); }
    catch (e) { console.log('skip', u.email, e.message); }
  }
  await close();
}

main().catch((e) => { console.error(e); process.exit(1); });
