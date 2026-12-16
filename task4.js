const fs = require('fs');
const path = require('path');

async function main() {
  const file = 'data_22.txt';
  const stream = fs.createWriteStream(file);
  for (let i = 1; i <= 100000; i++) {
    stream.write(`${i}, ${Math.floor(Math.random() * 1000) + 1}, Вариант 22\n`);
  }
  stream.end();
  await new Promise(r => stream.on('finish', r));
  
  const rl = require('readline').createInterface({ input: fs.createReadStream(file) });
  let sum = 0, count = 0;
  for await (const line of rl) {
    sum += parseInt(line.split(',')[1].trim(), 10);
    count++;
  }
  console.log(`Строк: ${count}, Сумма: ${sum}`);
  await fs.promises.writeFile('processed_22.txt', `Сумма: ${sum}`, 'utf8');
}
main();
