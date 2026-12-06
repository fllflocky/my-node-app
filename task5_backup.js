const fs = require('fs');
const fsp = require('fs').promises;
const path = require('path');
const { exec } = require('child_process');

const VARIANT = 22;
const SOURCE_DIR = path.join(__dirname, `source_${VARIANT}`);
const BACKUP_DIR = path.join(__dirname, `backup_${VARIANT}`);
const SYNC_REPORT = path.join(__dirname, `sync_report_${VARIANT}.txt`);
const ZIP_FILE = path.join(__dirname, `backup_${VARIANT}.zip`);

async function createTestStructure() {
  await fsp.mkdir(SOURCE_DIR, { recursive: true });
  await fsp.mkdir(path.join(SOURCE_DIR, 'sub1'), { recursive: true });
  await fsp.mkdir(path.join(SOURCE_DIR, 'sub2'), { recursive: true });
  await fsp.mkdir(path.join(SOURCE_DIR, 'sub3'), { recursive: true });

  const manifest = [];
  for (let i = 1; i <= 20; i++) {
    const ext = i % 3 === 0 ? '.txt' : i % 3 === 1 ? '.js' : '.json';
    const fileName = `file_${i}${ext}`;
    const content = `Данные для файла ${i}`.repeat(100);
    await fsp.writeFile(path.join(SOURCE_DIR, fileName), content, 'utf8');
    manifest.push({ name: fileName, size: content.length });
  }

  for (let i = 1; i <= 3; i++) {
    const subName = `sub${i}`;
    const fileName = `sub_file_${i}.txt`;
    const content = `Вложенный файл ${i}`.repeat(50);
    await fsp.writeFile(path.join(SOURCE_DIR, subName, fileName), content, 'utf8');
    manifest.push({ name: `${subName}/${fileName}`, size: content.length });
  }

  await fsp.writeFile(path.join(SOURCE_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log('Тестовая структура source_22 создана.');
}

async function copyWithStreams(src, dest) {
  return new Promise((resolve, reject) => {
    const readStream = fs.createReadStream(src);
    const writeStream = fs.createWriteStream(dest);
    readStream.on('error', reject);
    writeStream.on('error', reject);
    writeStream.on('finish', resolve);
    readStream.pipe(writeStream);
  });
}

async function copyFiles(srcDir, destDir) {
  await fsp.mkdir(destDir, { recursive: true });
  const items = await fsp.readdir(srcDir, { withFileTypes: true });

  for (const item of items) {
    const srcPath = path.join(srcDir, item.name);
    const destPath = path.join(destDir, item.name);

    if (item.isDirectory()) {
      await copyFiles(srcPath, destPath);
    } else if (item.isFile()) {
      const ext = path.extname(item.name).toLowerCase();
      if (['.txt', '.js', '.json'].includes(ext)) {
        await copyWithStreams(srcPath, destPath);
      } else {
        await fsp.copyFile(srcPath, destPath);
      }
    }
  }
}

async function syncDirectories(srcDir, destDir) {
  let added = 0, removed = 0, changed = 0, same = 0;
  const srcItems = await fsp.readdir(srcDir, { withFileTypes: true });
  
  for (const item of srcItems) {
    if (item.isFile()) {
      const srcPath = path.join(srcDir, item.name);
      const destPath = path.join(destDir, item.name);
      try {
        const srcStat = await fsp.stat(srcPath);
        const destStat = await fsp.stat(destPath);
        if (srcStat.size !== destStat.size) changed++;
        else same++;
      } catch {
        added++;
      }
    }
  }
  
  const report = `Совпадают: ${same}\nИзменены: ${changed}\nДобавлены: ${added}\nУдалены: ${removed}\n`;
  await fsp.writeFile(SYNC_REPORT, report, 'utf8');
  console.log('Отчет сохранен:', SYNC_REPORT);
}

async function createZip(sourceDir, outPath) {
  return new Promise((resolve, reject) => {
    const psCommand = `Compress-Archive -Path '${sourceDir}' -DestinationPath '${outPath}' -Force`;
    exec(`powershell -Command "${psCommand}"`, (err, stdout, stderr) => {
      if (err) {
        console.error('Ошибка архивации:', stderr);
        reject(err);
      } else {
        resolve();
      }
    });
  });
}

async function main() {
  await createTestStructure();
  console.log('Копирование в backup_22...');
  await copyFiles(SOURCE_DIR, BACKUP_DIR);
  console.log('Сравнение директорий...');
  await syncDirectories(SOURCE_DIR, BACKUP_DIR);
  console.log('Архивация backup_22...');
  await createZip(BACKUP_DIR, ZIP_FILE);
  console.log('Архив создан:', ZIP_FILE);
}
main();
