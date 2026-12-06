const fs = require('fs').promises;
const path = require('path');

const VARIANT = 22;
const TARGET_DIR = path.join(__dirname, `project_${VARIANT}`);
const REPORT_FILE = path.join(__dirname, `report_${VARIANT}.json`);

async function scanDirectory(dir) {
  let stats = { foldersCount: 0, filesCount: 0, totalSize: 0, extensions: {}, allFiles: [], variantMatches: [] };

  async function walk(currentDir) {
    const items = await fs.readdir(currentDir, { withFileTypes: true });
    for (const item of items) {
      const fullPath = path.join(currentDir, item.name);
      const relPath = path.relative(TARGET_DIR, fullPath);

      if (item.isDirectory()) {
        stats.foldersCount++;
        await walk(fullPath);
      } else if (item.isFile()) {
        stats.filesCount++;
        const fileStat = await fs.stat(fullPath);
        stats.totalSize += fileStat.size;
        const ext = path.extname(item.name).toLowerCase() || 'без расширения';
        
        if (!stats.extensions[ext]) stats.extensions[ext] = { count: 0, size: 0 };
        stats.extensions[ext].count++;
        stats.extensions[ext].size += fileStat.size;

        stats.allFiles.push({ name: item.name, path: relPath, size: fileStat.size, ext: ext });

        if (item.name.includes(VARIANT.toString())) stats.variantMatches.push(relPath);
      }
    }
  }
  await walk(dir);
  return stats;
}

async function main() {
  const stats = await scanDirectory(TARGET_DIR);
  const sortedFiles = [...stats.allFiles].sort((a, b) => b.size - a.size);
  const top5Big = sortedFiles.slice(0, 5);
  const top5Small = sortedFiles.slice(-5).reverse();

  console.log(`Общее количество папок: ${stats.foldersCount}`);
  console.log(`Общее количество файлов: ${stats.filesCount}`);
  console.log(`Общий размер: ${stats.totalSize} байт`);
  console.log('Расширения файлов:');
  for (const [ext, data] of Object.entries(stats.extensions)) {
    console.log(`${ext}: ${data.count} файлов (${data.size} байт)`);
  }
  console.log('Топ-5 самых больших файлов:');
  top5Big.forEach((f, i) => console.log(`${i + 1}. ${f.name} (${f.size} байт) - ${f.path}`));
  console.log('Топ-5 самых маленьких файлов:');
  top5Small.forEach((f, i) => console.log(`${i + 1}. ${f.name} (${f.size} байт) - ${f.path}`));
  
  const reportData = { targetDir: TARGET_DIR, stats, top5Big: top5Big.map(f => f.path), top5Small: top5Small.map(f => f.path) };
  await fs.writeFile(REPORT_FILE, JSON.stringify(reportData, null, 2), 'utf8');
  console.log(`Отчет сохранен: report_${VARIANT}.json`);
}
main();
