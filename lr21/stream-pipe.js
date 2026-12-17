/**
 * ЛР21 - Задание 3 (продвинутый уровень)
 * Сравнение pipe() и pipeline(): успех, ошибка, автозакрытие, цепочка потоков.
 * Запуск: node stream-pipe.js
 */

const fs = require('fs');
const path = require('path');
const { Transform, pipeline } = require('stream');

const DIR = __dirname;
const INPUT = path.join(DIR, 'input.txt');
const MISSING = path.join(DIR, 'missing.txt');
const OUT_PIPE = path.join(DIR, 'output-pipe.txt');
const OUT_PIPE_ERR = path.join(DIR, 'output-pipe-error.txt');
const OUT_PIPELINE = path.join(DIR, 'output-pipeline.txt');
const OUT_PIPELINE_ERR = path.join(DIR, 'output-pipeline-error.txt');
const OUT_CHAIN = path.join(DIR, 'output-chain.txt');

function ensureInput() {
  const content = [
    'Группа: ББМО-01-23',
    'Студент: Шингель Милана',
    'Лабораторная работа: No21',
    'Тема: Потоки в Node.js',
    'Строка для демонстрации цепочки потоков.',
  ].join('\n') + '\n';
  fs.writeFileSync(INPUT, content, 'utf8');
}

function fileSize(file) {
  try {
    return fs.statSync(file).size;
  } catch {
    return 0;
  }
}

function demoPipeSuccess() {
  return new Promise((resolve) => {
    console.log('=== Демонстрация pipe() ===');
    console.log('Чтение: input.txt');
    console.log('Запись: output-pipe.txt');

    const src = fs.createReadStream(INPUT);
    const dest = fs.createWriteStream(OUT_PIPE);

    dest.on('finish', () => {
      console.log('✔ Копирование завершено');
      console.log(`Размер: ${fileSize(OUT_PIPE)} байт\n`);
      resolve();
    });

    dest.on('error', (err) => {
      console.log(`✖ Ошибка записи: ${err.message}\n`);
      resolve();
    });

    src.on('error', (err) => {
      console.log(`✖ Ошибка чтения: ${err.message}`);
      // pipe() сам не закроет dest при ошибке источника — покажем это.
      setTimeout(() => {
        console.log(`Состояние dest.closed после ошибки: ${dest.closed}`);
        console.log(`Состояние dest.writableFinished: ${dest.writableFinished}`);
        console.log('⚠ Внимание: pipe() не закрыл целевой поток автоматически!');
        console.log('⚠ Возможна утечка ресурсов, поток нужно закрывать вручную.\n');
        if (!dest.destroyed) dest.destroy();
        resolve();
      }, 100);
    });

    src.pipe(dest);
  });
}

function demoPipeError() {
  return new Promise((resolve) => {
    console.log('=== Демонстрация pipe() с ошибкой ===');
    console.log('Чтение: missing.txt');

    const src = fs.createReadStream(MISSING);
    const dest = fs.createWriteStream(OUT_PIPE_ERR);

    src.on('error', (err) => {
      console.log(`✖ Ошибка: ${err.code}: ${err.message.split('\n')[0]}`);
      // Демонстрация проблемы pipe(): dest не закрывается автоматически.
      setTimeout(() => {
        console.log(`Состояние dest.closed после ошибки: ${dest.closed}`);
        console.log(`Состояние dest.writableFinished: ${dest.writableFinished}`);
        console.log('⚠ Внимание: pipe() не закрыл целевой поток!');
        console.log('⚠ Возможна утечка памяти/дескриптора.\n');
        if (!dest.destroyed) dest.destroy();
        resolve();
      }, 100);
    });

    dest.on('error', (err) => {
      console.log(`✖ Ошибка записи: ${err.message}`);
      resolve();
    });

    src.pipe(dest);
  });
}

function demoPipelineSuccess() {
  return new Promise((resolve) => {
    console.log('=== Демонстрация pipeline() ===');
    console.log('Чтение: input.txt');
    console.log('Запись: output-pipeline.txt');

    const src = fs.createReadStream(INPUT);
    const dest = fs.createWriteStream(OUT_PIPELINE);

    pipeline(src, dest, (err) => {
      if (err) {
        console.log(`✖ Ошибка: ${err.message}`);
      } else {
        console.log('✔ Копирование завершено');
        console.log(`Размер: ${fileSize(OUT_PIPELINE)} байт\n`);
      }
      resolve();
    });
  });
}

function demoPipelineError() {
  return new Promise((resolve) => {
    console.log('=== Демонстрация pipeline() с ошибкой ===');
    console.log('Чтение: missing.txt');

    const src = fs.createReadStream(MISSING);
    const dest = fs.createWriteStream(OUT_PIPELINE_ERR);

    pipeline(src, dest, (err) => {
      if (err) {
        console.log(`✖ Ошибка: ${err.code}: ${err.message.split('\n')[0]}`);
      }
      // pipeline() сам закрывает все потоки при ошибке.
      console.log(`Состояние src.destroyed: ${src.destroyed}`);
      console.log(`Состояние dest.destroyed: ${dest.destroyed}`);
      console.log(`Состояние dest.writableFinished: ${dest.writableFinished}`);
      console.log('✔ Все потоки автоматически закрыты');
      console.log('✔ Утечек нет\n');
      resolve();
    });
  });
}

function upperCaseTransform() {
  return new Transform({
    transform(chunk, encoding, callback) {
      callback(null, chunk.toString().toUpperCase());
    },
  });
}

function reverseTransform() {
  return new Transform({
    transform(chunk, encoding, callback) {
      const reversed = chunk.toString().split('').reverse().join('');
      callback(null, reversed);
    },
  });
}

function demoChain() {
  return new Promise((resolve) => {
    console.log('=== Цепочка потоков ===');
    console.log('input.txt → uppercase → reverse → output-chain.txt');

    const src = fs.createReadStream(INPUT);
    const upper = upperCaseTransform();
    const reverse = reverseTransform();
    const dest = fs.createWriteStream(OUT_CHAIN);

    pipeline(src, upper, reverse, dest, (err) => {
      if (err) {
        console.log(`✖ Ошибка цепочки: ${err.message}\n`);
      } else {
        console.log('✔ Обработка завершена');
        console.log(`Файл: ${path.basename(OUT_CHAIN)} (${fileSize(OUT_CHAIN)} байт)\n`);
      }
      resolve();
    });
  });
}

async function main() {
  ensureInput();
  await demoPipeSuccess();
  await demoPipeError();
  await demoPipelineSuccess();
  await demoPipelineError();
  await demoChain();
  console.log('Готово. Выходные файлы созданы в папке lr21.');
}

main().catch((err) => {
  console.error('Критическая ошибка:', err);
  process.exit(1);
});
