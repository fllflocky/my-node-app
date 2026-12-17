/**
 * ЛР21 - Задание 4 (сложный уровень)
 * Transform-потоки, Object Mode, async iterator, цепочка обработки.
 * Запуск: node stream-transform.js
 */

const { Readable, Transform, Writable, pipeline } = require('stream');
const { promisify } = require('util');
const pipelineAsync = promisify(pipeline);

const GROUP = 'ББМО-01-23';

class UpperCaseTransform extends Transform {
  constructor(options = {}) {
    super(options);
    this.prefix = `[${GROUP}] `;
  }

  _transform(chunk, encoding, callback) {
    const input = chunk.toString().trim();
    if (!input) return callback();
    const output = this.prefix + input.toUpperCase();
    // Показываем преобразование на каждом элементе
    console.log(`Вход:  "${input}"`);
    console.log(`Выход: "${output}"\n`);
    callback(null, output + '\n');
  }
}

class JsonParserTransform extends Transform {
  constructor(options = {}) {
    super({ ...options, objectMode: true });
  }

  _transform(chunk, encoding, callback) {
    const lines = chunk.toString().split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    for (const line of lines) {
      try {
        const obj = JSON.parse(line);
        this.push(obj);
      } catch (err) {
        this.emit('error', new Error(`Некорректный JSON: ${line}`));
        return;
      }
    }
    callback();
  }
}

class FilterTransform extends Transform {
  constructor(predicate, options = {}) {
    super({ ...options, objectMode: true });
    this.predicate = predicate;
    this.passed = 0;
    this.total = 0;
  }

  _transform(obj, encoding, callback) {
    this.total += 1;
    if (this.predicate(obj)) {
      this.passed += 1;
      this.push(obj);
    }
    callback();
  }
}

class ObjectLogWritable extends Writable {
  constructor(label = 'OBJECT', options = {}) {
    super({ ...options, objectMode: true });
    this.label = label;
    this.count = 0;
  }

  _write(obj, encoding, callback) {
    this.count += 1;
    console.log(`[${this.label}] ${JSON.stringify(obj)}`);
    callback();
  }
}

function createLineReadable(lines) {
  return Readable.from(lines.map((l) => l + '\n'));
}

async function demoUpperCase() {
  console.log('=== Демонстрация Transform-потока (UpperCaseTransform) ===');
  const source = createLineReadable([
    'группа ббмо-01-23',
    'студент шингель милана',
  ]);
  const upper = new UpperCaseTransform();
  const sink = new Writable({
    write(chunk, encoding, callback) {
      // вывод уже сделан внутри UpperCaseTransform; здесь просто потребляем поток
      callback();
    },
  });

  await pipelineAsync(source, upper, sink);
}

async function demoJsonAndFilter() {
  console.log('=== Демонстрация JsonParserTransform + FilterTransform (Object Mode) ===');

  const jsonLines = [
    JSON.stringify({ id: 1, name: 'Иван', group: 'ББМО-01-23' }),
    JSON.stringify({ id: 2, name: 'Мария', group: 'ББМО-02-23' }),
    JSON.stringify({ id: 3, name: 'Петр', group: 'ББМО-01-23' }),
    JSON.stringify({ id: 4, name: 'Анна', group: 'ББМО-01-23' }),
  ];

  const source = createLineReadable(jsonLines);
  const parser = new JsonParserTransform();
  const logger = new ObjectLogWritable('OBJECT');

  // Сначала покажем все объекты
  await pipelineAsync(source, parser, logger);

  console.log(`\nПосле фильтрации (только ${GROUP}):`);
  const source2 = createLineReadable(jsonLines);
  const parser2 = new JsonParserTransform();
  const filter = new FilterTransform((obj) => obj.group === GROUP);
  const logger2 = new ObjectLogWritable('FILTERED');
  await pipelineAsync(source2, parser2, filter, logger2);
  console.log(`(прошло фильтр: ${filter.passed} из ${filter.total})\n`);
}

async function demoAsyncIterator() {
  console.log('=== Демонстрация async iterator (for await ... of) ===');

  async function* generate() {
    const items = ['Данные 1', 'Данные 2', 'Данные 3'];
    for (const item of items) {
      await new Promise((r) => setTimeout(r, 30));
      yield item;
    }
  }

  const readable = Readable.from(generate());
  let n = 0;
  for await (const chunk of readable) {
    n += 1;
    console.log(`[ASYNC] Получен чанк ${n}: "${chunk}"`);
  }
  console.log('[ASYNC] Поток завершён\n');
}

async function demoTransformChain() {
  console.log('=== Цепочка Transform ===');
  console.log('Читаем → UpperCase → Filter(длина > 25) → Записываем\n');

  const lines = [
    'студент иванов',
    'студент мария петрова',
    'курс 2',
    'группа ббмо-01-23',
    'лабораторная работа номер двадцать один',
    'node streams demo',
    'потоки позволяют обрабатывать данные по частям',
    'это экономит память',
    'фильтр оставит длинные строки',
    'конец списка',
  ];

  const source = Readable.from(lines);
  const upper = new Transform({
    objectMode: true,
    transform(line, enc, cb) {
      const out = `[${GROUP}] ${String(line).toUpperCase()}`;
      console.log(`[UPPER] ${out}`);
      cb(null, out);
    },
  });
  const filter = new FilterTransform((s) => String(s).length > 25, { objectMode: true });
  const collected = [];
  const sink = new Writable({
    objectMode: true,
    write(obj, enc, cb) {
      collected.push(String(obj));
      console.log(`[WRITE] ${obj}`);
      cb();
    },
  });

  await pipelineAsync(source, upper, filter, sink);
  console.log(`\n✔ Обработано ${lines.length} строк, отфильтровано ${filter.passed}`);
  console.log(`Записано: ${collected.length}\n`);
}

async function main() {
  await demoUpperCase();
  await demoJsonAndFilter();
  await demoAsyncIterator();
  await demoTransformChain();
  console.log('Готово.');
}

main().catch((err) => {
  console.error('[ERROR]', err.message);
  process.exit(1);
});
