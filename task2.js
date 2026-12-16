const fs = require('fs').promises;
const path = require('path');

async function main() {
  const base = 'project_22';
  const folders = ['src', 'src/modules', 'src/components', 'src/utils', 'data', 'data/input', 'data/output', 'temp'];
  
  for (let f of folders) {
    await fs.mkdir(path.join(base, f), { recursive: true });
    await fs.writeFile(path.join(base, f, 'info.txt'), 'Папка ' + f, 'utf8');
    await fs.writeFile(path.join(base, f, 'README.md'), new Date().toISOString(), 'utf8');
  }
  
  await fs.rename(path.join(base, 'temp'), path.join(base, 'data/temp'));
  await fs.rename(path.join(base, 'data/output'), path.join(base, 'data/results'));
  await fs.rm(path.join(base, 'data/temp'), { recursive: true });
  
  console.log('Структура создана и изменена.');
}
main();
