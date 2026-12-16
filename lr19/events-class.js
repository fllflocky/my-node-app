const EventEmitter = require('events');

const GROUP = 'ББМО-01-23';

class DatabaseConnection extends EventEmitter {
  connect() {
    console.log('[EVENT] Подключение к БД...');
    this.emit('connect', { group: GROUP, message: 'Соединение установлено' });
  }

  query(sql) {
    console.log(`[EVENT] Выполнение запроса: ${sql}`);
    const result = sql.toUpperCase().startsWith('SELECT') ? '50 записей' : '1 запись добавлена';
    this.emit('query', { sql, result });
  }

  close() {
    console.log('[EVENT] Закрытие соединения');
    this.emit('close', { message: 'Соединение закрыто' });
  }

  triggerError() {
    const err = new Error('Connection timeout');
    this.emit('error', err);
  }
}

function demoNormalFlow() {
  console.log(`=== DatabaseConnection (группа ${GROUP}) ===`);

  const db = new DatabaseConnection();

  db.on('connect', ({ message }) => console.log(`[EVENT] ${message}`));
  db.on('query', ({ result }) => console.log(`[EVENT] Результат: ${result}`));
  db.on('close', ({ message }) => console.log(`[EVENT] ${message}`));
  db.on('error', (err) => console.log(`[EVENT] Ошибка: ${err.message}`));

  db.connect();
  db.query('SELECT * FROM students');
  db.query('INSERT INTO students');
  db.close();
}

function demoErrorWithoutListener() {
  console.log('\n=== Демонстрация ошибки без слушателя error ===');
  console.log('Сейчас будет выброшено исключение (как в Node.js без слушателя error):');

  const db = new DatabaseConnection();
  db.triggerError(); // намеренно без db.on('error')
}

try {
  demoNormalFlow();
  demoErrorWithoutListener();
} catch (err) {
  console.log('(без слушателя error — процесс упал бы с исключением)');
  console.log(`Поймано исключение: ${err.message}`);
}
