const fs = require('fs').promises;
const path = require('path');

const VARIANT = 22;
const BASE_DIR = path.join(__dirname, `project_${VARIANT}`);

async function createDirWithFiles(dirPath, description) {
  await fs.mkdir(dirPath, { recursive: true });
  await fs.writeFile(path.join(dirPath, 'info.txt'), `Назначение: ${description}`, 'utf8');
 
  await fs.writeFile(path.join(dirPath, 'README.md'), `Дата: ${new Date().toISOString()}`, 'utf8');
}


async function printTree(dir, prefix = '') {
  const items = await fs.readdir(dir, { withFileTypes: true });
  const dirs = items.filter(i => i.isDirectory());
  for (const d of dirs) {
    console.log(`${prefix}📁 ${d.name}/`);
    await printTree(path.join(dir, d.name), prefix + '  ');
  }
}

async function main() {
  try {
  
    console.log('Создание структуры каталогов...');
    await createDirWithFiles(path.join(BASE_DIR, 'src'), 'Исходный код');
    await createDirWithFiles(path.join(BASE_DIR, 'src/modules'), 'Модули');
    await createDirWithFiles(path.join(BASE_DIR, 'src/components'), 'Компоненты');
    await createDirWithFiles(path.join(BASE_DIR, 'src/utils'), 'Утилиты');
    await createDirWithFiles(path.join(BASE_DIR, 'data'), 'Данные');
    await createDirWithFiles(path.join(BASE_DIR, 'data/input'), 'Входные данные');
    await createDirWithFiles(path.join(BASE_DIR, 'data/output'), 'Выходные данные');
    await createDirWithFiles(path.join(BASE_DIR, 'temp'), 'Временные файлы');

    
    console.log('\nИсходное дерево');
    console.log(`📁 project_${VARIANT}/`);
    await printTree(BASE_DIR, '  ');

  
    console.log('\nПеремещение temp в data...');
    const oldTempPath = path.join(BASE_DIR, 'temp');
    const newTempPath = path.join(BASE_DIR, 'data/temp');
    await fs.rename(oldTempPath, newTempPath);

  
    console.log('Переименование data/output в data/results...');
    const oldOutputPath = path.join(BASE_DIR, 'data/output');
    const newResultsPath = path.join(BASE_DIR, 'data/results');
    await fs.rename(oldOutputPath, newResultsPath);

    console.log('Удаление папки temp со всем содержимым...');
    await fs.rm(newTempPath, { recursive: true, force: true });

    
    console.log('\nОбновленное дерево');
    console.log(`📁 project_${VARIANT}/`);
    await printTree(BASE_DIR, '  ');

  } catch (err) {
    console.error('Ошибка:', err.message);
  }
}

main();
