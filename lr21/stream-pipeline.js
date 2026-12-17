/**
 * ЛР21 - Задание 5 (экспертный уровень)
 * Полноценный конвейер: Readable -> Transforms -> Writable (CSV)
 * + backpressure, мониторинг, ошибки, таймаут/отмена, async iterator.
 *
 * Запуск: node stream-pipeline.js
 */

const fs = require('fs');
const path = require('path');
const { Readable, Transform, Writable, pipeline } = require('stream');
const { promisify } = require('util');
const pipelineAsync = promisify(pipeline);

const DIR = __dirname;
const CSV_PATH = path.join(DIR, 'students.csv');
const ERR_PATH = path.join(DIR, 'errors.log');

const GROUP = 'ББМО-01-23';
const TOTAL = 10000;
const BATCH = 100;
const TIMEOUT_MS = 10000;

// --- утилиты ---
function mulberry32(seed) {
  let t = seed >>> 0;
  return function () {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function seedFromString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  return h >>> 0;
}

const NAMES = ['Иван', 'Мария', 'Петр', 'Анна', 'Дмитрий', 'Ольга', 'Сергей', 'Елена', 'Алексей', 'Наталья'];
const SURNAMES = ['Иванов', 'Петрова', 'Сидоров', 'Кузнецова', 'Смирнов', 'Попова', 'Васильев', 'Новикова', 'Морозов', 'Волкова'];

function makeStudent(id, rnd) {
  const name = `${NAMES[Math.floor(rnd() * NAMES.length)]} ${SURNAMES[Math.floor(rnd() * SURNAMES.length)]}`;
  const course = 1 + Math.floor(rnd() * 4);
  // оценка 2.0..5.0 с одним знаком
  const grade = Math.round((2 + rnd() * 3) * 10) / 10;
  return { id, name, group: GROUP, course, grade };
}

function formatMs(ms) {
  return (ms / 1000).toFixed(1);
}

function progressBar(current, total, width = 20) {
  const ratio = Math.min(1, current / total);
  const filled = Math.round(ratio * width);
  const bar = '█'.repeat(filled) + '░'.repeat(width - filled);
  const pct = Math.round(ratio * 100);
  return `${bar} ${pct}% | ${current}/${total}`;
}

function logErrorToFile(message) {
  const line = `[${new Date().toISOString().replace('T', ' ').slice(0, 19)}] [${GROUP}] ${message}\n`;
  fs.appendFileSync(ERR_PATH, line, 'utf8');
}

// --- источник ---
class StudentReadable extends Readable {
  constructor({ total = TOTAL, batch = BATCH, delayMs = 0 } = {}) {
    super({ objectMode: true, highWaterMark: 100 });
    this.total = total;
    this.batch = batch;
    this.delayMs = delayMs;
    this.current = 1;
    this.rnd = mulberry32(seedFromString(GROUP));
  }

  _read() {
    const pushBatch = () => {
      const limit = Math.min(this.current + this.batch, this.total + 1);
      for (; this.current < limit; this.current++) {
        // намеренно генерируем редкие невалидные записи для демонстрации ValidateTransform
        const badRoll = this.rnd();
        if (badRoll < 0.0015 && this.current > 1) {
          // отсутствует name
          this.push({ id: this.current, group: GROUP, course: 2, grade: 4.0 });
        } else if (badRoll < 0.003 && this.current > 1) {
          // некорректный grade
          const s = makeStudent(this.current, this.rnd);
          s.grade = 7.5;
          this.push(s);
        } else {
          this.push(makeStudent(this.current, this.rnd));
        }
      }
      if (this.current > this.total) {
        this.push(null);
      }
    };

    if (this.delayMs > 0) {
      setTimeout(pushBatch, this.delayMs);
    } else {
      pushBatch();
    }
  }
}

// --- трансформы ---
class ValidateTransform extends Transform {
  constructor(stats, options = {}) {
    super({ ...options, objectMode: true, highWaterMark: 100 });
    this.stats = stats;
  }
  _transform(obj, enc, cb) {
    this.stats.generated++;
    const errors = [];
    if (!obj || typeof obj !== 'object') errors.push('не объект');
    if (obj && (obj.id === undefined || obj.id === null)) errors.push('отсутствует id');
    if (obj && (!obj.name || typeof obj.name !== 'string')) errors.push(`id=${obj.id}, отсутствует name`);
    if (obj && (typeof obj.grade !== 'number' || obj.grade < 2 || obj.grade > 5)) {
      errors.push(`id=${obj.id}, некорректный grade`);
    }
    if (errors.length) {
      this.stats.errors += errors.length;
      for (const e of errors) logErrorToFile(`Ошибка валидации: ${e}`);
      return cb(); // отбрасываем невалидный объект
    }
    this.stats.validated++;
    cb(null, obj);
  }
}

class EnrichTransform extends Transform {
  constructor(stats, options = {}) {
    super({ ...options, objectMode: true, highWaterMark: 100 });
    this.stats = stats;
  }
  _transform(obj, enc, cb) {
    // Добавляем вычисляемое поле averageGrade (имитация: на основе grade + небольшой шум)
    const noise = ((obj.id % 5) - 2) * 0.1;
    const avg = Math.max(2, Math.min(5, Math.round((obj.grade + noise) * 10) / 10));
    obj.averageGrade = avg;
    this.stats.enriched++;
    cb(null, obj);
  }
}

class FilterTransform extends Transform {
  constructor(stats, options = {}) {
    super({ ...options, objectMode: true, highWaterMark: 100 });
    this.stats = stats;
    this.minGrade = 3;
  }
  _transform(obj, enc, cb) {
    if (obj.grade > this.minGrade) {
      this.stats.filtered++;
      cb(null, obj);
    } else {
      cb(); // отфильтрован
    }
  }
}

class FormatTransform extends Transform {
  constructor(stats, options = {}) {
    super({ ...options, objectMode: true, highWaterMark: 100 });
    this.stats = stats;
    this.headerWritten = false;
  }
  _transform(obj, enc, cb) {
    let out = '';
    if (!this.headerWritten) {
      out += 'id,name,group,course,grade,averageGrade\n';
      this.headerWritten = true;
    }
    out += `${obj.id},${obj.name},${obj.group},${obj.course},${obj.grade},${obj.averageGrade}\n`;
    cb(null, out);
  }
}

// --- приёмник ---
class CsvWritable extends Writable {
  constructor(filePath, stats, { total = TOTAL, highWaterMark = 1024 } = {}) {
    super({ highWaterMark });
    this.filePath = filePath;
    this.stats = stats;
    this.total = total;
    this.fd = fs.openSync(filePath, 'w');
    this.lastPrint = 0;
    this.backpressureCount = 0;
  }

  _write(chunk, enc, cb) {
    fs.write(this.fd, chunk, 0, chunk.length, null, (err) => {
      if (err) return cb(err);
      // считаем записанные строки примерно по переводам строк (минус заголовок учтём грубо)
      const lines = chunk.toString().split('\n').filter((l) => l && !l.startsWith('id,')).length;
      this.stats.written += lines;
      this._printProgress();
      cb();
    });
  }

  _printProgress() {
    const now = Date.now();
    if (now - this.lastPrint < 300 && this.stats.written < this.stats.filtered) return;
    this.lastPrint = now;
    const elapsed = (now - this.stats.startTime) / 1000;
    const speed = elapsed > 0 ? Math.round(this.stats.generated / elapsed) : 0;
    const pct = Math.min(this.stats.generated, this.total);
    process.stdout.write(`\r[PROGRESS] ${progressBar(pct, this.total)} | ${speed} записей/сек   `);
  }

  _final(cb) {
    this._printProgress();
    process.stdout.write('\n');
    fs.close(this.fd, cb);
  }

  _destroy(err, cb) {
    try { fs.closeSync(this.fd); } catch (_) {}
    cb(err);
  }
}

function createStats() {
  return {
    generated: 0,
    validated: 0,
    enriched: 0,
    filtered: 0,
    written: 0,
    errors: 0,
    startTime: Date.now(),
    backpressureEvents: 0,
  };
}

function attachBackpressureLogging(writable, stats, label) {
  // Перехватываем write для демонстрации backpressure
  const origWrite = writable.write.bind(writable);
  let logged = false;
  writable.write = (chunk, enc, cb) => {
    const ok = origWrite(chunk, enc, cb);
    if (!ok && !logged) {
      logged = true;
      stats.backpressureEvents++;
      console.log(`\n[BACKPRESSURE] ${label} переполнен (write() вернул false). Ожидаем drain...`);
    }
    return ok;
  };
  writable.on('drain', () => {
    if (logged) {
      console.log('[DRAIN] Буфер освобождён, продолжаем запись');
      logged = false;
    }
  });
}

async function runPipeline({ timeoutMs = TIMEOUT_MS, delayMs = 0, label = 'основной запуск', demoBackpressure = false } = {}) {
  // reset output files for a clean run
  fs.writeFileSync(ERR_PATH, '', 'utf8');
  if (fs.existsSync(CSV_PATH)) fs.unlinkSync(CSV_PATH);

  const stats = createStats();
  const ac = new AbortController();
  const { signal } = ac;

  const source = new StudentReadable({ total: TOTAL, batch: BATCH, delayMs });
  const validate = new ValidateTransform(stats);
  const enrich = new EnrichTransform(stats);
  const filter = new FilterTransform(stats);
  const format = new FormatTransform(stats);
  const sink = new CsvWritable(CSV_PATH, stats, { total: TOTAL, highWaterMark: demoBackpressure ? 64 : 16 * 1024 });

  if (demoBackpressure) {
    attachBackpressureLogging(sink, stats, 'Writable');
  }

  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ac.abort(new Error(`Таймаут ${timeoutMs} мс`));
  }, timeoutMs);

  // Навешиваем обработчики ошибок на потоки (для отчётности/демонстрации)
  for (const s of [source, validate, enrich, filter, format, sink]) {
    s.on('error', (err) => {
      if (signal.aborted) return;
      logErrorToFile(`Ошибка потока: ${err.message}`);
    });
  }

  const started = Date.now();
  try {
    await pipelineAsync(source, validate, enrich, filter, format, sink, { signal });
    clearTimeout(timer);
    const elapsed = Date.now() - started;
    return { stats, elapsed, timedOut: false, aborted: false };
  } catch (err) {
    clearTimeout(timer);
    const elapsed = Date.now() - started;
    if (signal.aborted || timedOut) {
      // гарантируем освобождение ресурсов
      for (const s of [source, validate, enrich, filter, format, sink]) {
        if (!s.destroyed) s.destroy();
      }
      return { stats, elapsed, timedOut: true, aborted: true, error: err };
    }
    throw err;
  }
}

function printResults({ stats, elapsed }) {
  const seconds = elapsed / 1000;
  const speed = seconds > 0 ? Math.round(stats.generated / seconds) : 0;
  const sizeKb = fs.existsSync(CSV_PATH) ? (fs.statSync(CSV_PATH).size / 1024) : 0;

  console.log('\n=== Результаты ===');
  console.log(`Всего сгенерировано:    ${stats.generated}`);
  console.log(`Прошло валидацию:       ${stats.validated}`);
  console.log(`Обогащено:              ${stats.enriched}`);
  console.log(`Отфильтровано:          ${stats.filtered}`);
  console.log(`Записано в CSV:         ${stats.written}`);
  console.log(`Ошибок:                 ${stats.errors}`);
  console.log(`Время выполнения:       ${formatMs(elapsed)} сек`);
  console.log(`Средняя скорость:       ${speed} записей/сек`);
  console.log(`\nФайл: students.csv (${sizeKb.toFixed(1)} КБ)`);
}

async function demoAsyncIterator() {
  console.log('\n=== Сравнение с async iterator ===');
  // Читаем уже сгенерированный CSV как поток и считаем строки через for await
  const start = Date.now();
  let lines = 0;
  const stream = fs.createReadStream(CSV_PATH, { encoding: 'utf8', highWaterMark: 64 * 1024 });
  let leftover = '';
  for await (const chunk of stream) {
    const data = leftover + chunk;
    const parts = data.split('\n');
    leftover = parts.pop();
    for (const line of parts) {
      if (line && !line.startsWith('id,')) lines++;
    }
  }
  if (leftover && !leftover.startsWith('id,')) lines++;
  const elapsed = Date.now() - start;
  const speed = elapsed > 0 ? Math.round(lines / (elapsed / 1000)) : lines;
  console.log(`[ASYNC] Обработано: ${lines} записей за ${formatMs(elapsed)} сек`);
  console.log(`Скорость: ${speed} записей/сек`);
}

async function demoTimeout() {
  console.log('\n=== Отмена по таймауту ===');
  console.log('Запуск с таймаутом 100 мс (искусственная задержка источника)...');
  // delayMs делает источник медленным, timeout маленький -> сработает отмена
  const result = await runPipeline({ timeoutMs: 100, delayMs: 5, label: 'timeout-demo', demoBackpressure: false });
  if (result.timedOut) {
    console.log('✖ Таймаут! Обработка отменена');
    console.log('✔ Все потоки корректно закрыты (destroy вызван)');
    console.log('✔ Ресурсы освобождены');
  } else {
    console.log('(!) Не успел сработать таймаут — увеличьте задержку/уменьшите таймаут');
  }
}

async function main() {
  console.log(`=== Конвейер обработки данных (группа ${GROUP}) ===\n`);
  console.log(`Источник: ${TOTAL} студентов`);
  console.log('Фильтр: оценка > 3\n');

  // 1) Основной запуск с демонстрацией backpressure
  const result = await runPipeline({ timeoutMs: TIMEOUT_MS, delayMs: 0, label: 'main', demoBackpressure: true });
  printResults(result);

  if (result.stats.backpressureEvents > 0) {
    console.log(`\n=== Демонстрация backpressure ===`);
    console.log(`[BACKPRESSURE] Событий backpressure: ${result.stats.backpressureEvents}`);
    console.log('[BACKPRESSURE] write() возвращал false, запись приостанавливалась до drain');
    console.log('[DRAIN] После drain запись возобновлялась (см. лог выше)');
  } else {
    console.log('\n=== Демонстрация backpressure ===');
    console.log('[INFO] Backpressure не проявился при текущих настройках (буфер успевал освобождаться).');
    console.log('[INFO] Для гарантии можно уменьшить highWaterMark у Writable (в коде demoBackpressure=true).');
  }

  // 2) Таймаут/отмена
  await demoTimeout();

  // 3) Восстанавливаем корректный результат после демо таймаута
  console.log('\n=== Восстановление итогового файла после демо таймаута ===');
  const finalResult = await runPipeline({ timeoutMs: TIMEOUT_MS, delayMs: 0, label: 'restore', demoBackpressure: false });
  printResults(finalResult);

  // 4) Сравнение с async iterator
  await demoAsyncIterator();

  console.log('\nГотово. Файлы: students.csv, errors.log');
}

main().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});
