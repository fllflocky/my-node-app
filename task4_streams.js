const fs = require('fs');
const fsp = require('fs').promises;
const path = require('path');
const readline = require('readline');

const VARIANT = 22;
const INPUT_FILE = path.join(__dirname, `data_${VARIANT}.txt`);
const OUTPUT_FILE = path.join(__dirname, `processed_${VARIANT}.txt`);
const LINES_COUNT = 100000;

async function generateFile() {
  const stream = fs.createWriteStream(INPUT_FILE);
  for (let i = 1; i <= LINES_COUNT; i++) {
    const num = Math.floor(Math.random() * 1000) + 1;
    const line = `${i}, ${num}, Вариант ${VARIANT}\n`;
    if (!stream.write(line)) {
      await new Promise(resolve => stream.once('drain', resolve));
    }
  }
  stream.end();
  await new Promise(resolve => stream.on('finish', resolve));
}

async function processFile() {
  const fileStream = fs.createReadStream(INPUT_FILE);
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  let sum = 0;
  let count = 0;
  let min = Infinity;
  let max = -Infinity;
  const numbers = [];
  let lastPercent = 0;

  for await (const line of rl) {
    const parts = line.split(',');
    if (parts.length < 2) continue;
    const num = parseInt(parts[1].trim(), 10);
    
    sum += num;
    count++;
    if (num < min) min = num;
    if (num > max) max = num;
    numbers.push(num);

    const percent = Math.floor((count / LINES_COUNT) * 100);
    if (percent >= lastPercent + 10) {
      lastPercent = percent;
      console.log(`Прогресс: ${percent}% (${count} строк)`);
    }
  }

  numbers.sort((a, b) => a - b);
  let median = 0;
  const mid = Math.floor(numbers.length / 2);
  if (numbers.length % 2 === 0) {
    median = (numbers[mid - 1] + numbers[mid]) / 2;
  } else {
    median = numbers[mid];
  }

  const avg = sum / count;
  const result = `Всего строк: ${count}\nСумма: ${sum}\nСреднее: ${avg.toFixed(2)}\nМаксимум: ${max}\nМинимум: ${min}\nМедиана: ${median}\n`;
  await fsp.writeFile(OUTPUT_FILE, result, 'utf8');
  console.log(`Результаты сохранены в: processed_${VARIANT}.txt`);
}

async function main() {
  console.time('Время выполнения');
  try {
    await fsp.access(INPUT_FILE);
  } catch {
    console.log(`Генерация файла data_${VARIANT}.txt...`);
    await generateFile();
  }
  console.log(`Обработка файла data_${VARIANT}.txt...`);
  await processFile();
  console.timeEnd('Время выполнения');
}
main();
