const fs = require('fs').promises;
const path = require('path');

async function main() {
  const dir = 'project_22';
  let files = 0, dirs = 0, size = 0;
  
  async function scan(d) {
    const items = await fs.readdir(d, { withFileTypes: true });
    for (const i of items) {
      if (i.isDirectory()) { dirs++; await scan(path.join(d, i.name)); }
      else { files++; size += (await fs.stat(path.join(d, i.name))).size; }
    }
  }
  await scan(dir);
  console.log(`Папок: ${dirs}, Файлов: ${files}, Размер: ${size}`);
  await fs.writeFile('report_22.json', JSON.stringify({ files, dirs, size }), 'utf8');
}
main();
