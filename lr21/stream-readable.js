/**
 * ЛР21 - Задание 1 (базовый уровень)
 * Простой Readable-поток: генерация данных по частям + чтение в flowing-режиме.
 * Запуск: node stream-readable.js
 */

const { Readable } = require('stream');

const GROUP = 'ББМО-01-23';
const STUDENT = 'Шингель Милана';

class InfoReadable extends Readable {
  constructor(options = {}) {
    super(options);
    this.parts = [
      `Группа: ${GROUP}`,
      `Студент: ${STUDENT}`,
      'Лабораторная работа: No21',
      'Тема: Потоки в Node.js',
    ];
    this.index = 0;
  }

  _read() {
    if (this.index < this.parts.length) {
      const chunk = this.parts[this.index++];
      // Передаём по одному "чанку" за вызов _read.
      this.push(chunk);
    } else {
      // null сигнализирует о конце потока.
      this.push(null);
    }
  }
}

function main() {
  console.log('=== Демонстрация Readable-потока ===\n');

  const readable = new InfoReadable({ encoding: 'utf8' });

  let chunkCount = 0;
  let totalBytes = 0;

  readable.on('data', (chunk) => {
    chunkCount += 1;
    totalBytes += Buffer.byteLength(chunk, 'utf8');
    console.log(`[CHUNK ${chunkCount}] ${chunk}`);
  });

  readable.on('end', () => {
    console.log('\n[END] Поток завершён');
    console.log(`Всего получено чанков: ${chunkCount}`);
    console.log(`Общий размер данных: ${totalBytes} байт`);
  });

  readable.on('error', (err) => {
    console.error('[ERROR] Ошибка чтения потока:', err.message);
  });
}

main();
