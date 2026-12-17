/**
 * ЛР21 - Задание 2 (базовый уровень)
 * Writable-поток с демонстрацией backpressure (highWaterMark + drain).
 * Запуск: node stream-writable.js
 */

const { Writable } = require('stream');

const GROUP = 'ББМО-01-23';
const STUDENT = 'Шингель Милана';

class ConsoleWritable extends Writable {
  constructor(options = {}) {
    super(options);
    this.chunks = 0;
  }

  _write(chunk, encoding, callback) {
    this.chunks += 1;
    const text = chunk.toString();
    console.log(`[WRITE] ${text.trimEnd()}`);
    // Небольшая задержка имитирует медленный приёмник, чтобы проявился backpressure.
    setTimeout(callback, 20);
  }

  _final(callback) {
    console.log('\n[FINISH] Все данные записаны');
    console.log(`Всего записано: ${this.chunks} чанка`);
    callback();
  }
}

function main() {
  console.log('=== Демонстрация Writable-потока ===\n');

  // Маленький highWaterMark, чтобы легко увидеть возврат false и событие drain.
  const writable = new ConsoleWritable({ highWaterMark: 16 });

  writable.on('drain', () => {
    console.log('[DRAIN] Буфер освобождён, продолжаем запись');
  });

  writable.on('error', (err) => {
    console.error('[ERROR] Ошибка записи:', err.message);
  });

  const messages = [
    `Группа: ${GROUP}\n`,
    `Студент: ${STUDENT}\n`,
    'Лабораторная работа: No21\n',
    'Тема: Потоки в Node.js\n',
  ];

  let i = 0;

  function writeNext() {
    let canContinue = true;

    while (i < messages.length && canContinue) {
      const msg = messages[i++];
      const ok = writable.write(msg);
      console.log(`write() вернул: ${ok}${ok ? '' : '  ← буфер переполнен!'}\n`);

      if (!ok) {
        // Буфер переполнен: ждём drain, затем продолжим.
        canContinue = false;
        writable.once('drain', () => {
          // drain уже залогирован обработчиком выше
          writeNext();
        });
      }
    }

    if (i >= messages.length && canContinue) {
      writable.end();
    }
  }

  writeNext();
}

main();
