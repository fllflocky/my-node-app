const fs = require('fs');
const util = require('util');
const path = require('path');

const writeFileAsync = util.promisify(fs.writeFile);
const readFileAsync = util.promisify(fs.readFile);

const TEST_DIR = './perf-test';
if (!fs.existsSync(TEST_DIR)) fs.mkdirSync(TEST_DIR);

const ITERATIONS = 100;
const fileName = (i) => path.join(TEST_DIR, `file_${i}.txt`);
const content = 'Тестовые данные для проверки производительности';

async function runTests() {
  console.log(`ТЕСТ ПРОИЗВОДИТЕЛЬНОСТИ (${ITERATIONS} файлов)\n`);

  // 1. Синхронный подход
  console.time('Синхронный (Sync)');
  for (let i = 0; i < ITERATIONS; i++) {
    fs.writeFileSync(fileName(i), content);
  }
  console.timeEnd('Синхронный (Sync)');

  // 2. Колбэки
  await new Promise((resolve) => {
    console.time('Асинхронный (Callbacks)');
    let completed = 0;
    for (let i = 0; i < ITERATIONS; i++) {
      fs.writeFile(fileName(i), content, () => {
        completed++;
        if (completed === ITERATIONS) {
          console.timeEnd('Асинхронный (Callbacks)');
          resolve();
        }
      });
    }
  });

  // 3. Промисы (async/await)
  console.time('Асинхронный (Promises)');
  const promises = [];
  for (let i = 0; i < ITERATIONS; i++) {
    promises.push(writeFileAsync(fileName(i), content));
  }
  await Promise.all(promises);
  console.timeEnd('Асинхронный (Promises)');

  // Очистка
  console.log('\nОчистка тестовых файлов...');
  for (let i = 0; i < ITERATIONS; i++) {
    fs.unlinkSync(fileName(i));
  }
  fs.rmdirSync(TEST_DIR);
  console.log('Готово!');
}

runTests();
