const fs = require('fs').promises;
const path = require('path');
const { exec } = require('child_process');

async function main() {
  const src = 'source_22';
  await fs.mkdir(src, { recursive: true });
  for (let i = 1; i <= 20; i++) {
    await fs.writeFile(path.join(src, `file_${i}.txt`), `Данные ${i}`, 'utf8');
  }
  console.log('20 файлов создано.');
  
  exec(`powershell Compress-Archive -Path '${src}' -DestinationPath 'backup_22.zip' -Force`, (err) => {
    if (err) console.error('Ошибка архивации');
    else console.log('Архив backup_22.zip создан.');
  });
}
main();
