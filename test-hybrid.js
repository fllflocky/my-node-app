const FileManagerHybrid = require('./fileOperationsHybrid');
const manager = new FileManagerHybrid('./test-data-hybrid');

console.log('ТЕСТИРОВАНИЕ ГИБРИДНОГО ПОДХОДА\n');

// 1. Использование с колбэком
console.log('1. Создание файла через колбэк...');
manager.createFile('hybrid1.txt', 'Текст через колбэк', (err, path) => {
  if (err) return console.error(err);
  console.log(`  Файл создан: ${path}`);

  // 2. Использование с промисом
  console.log('\n2. Чтение файла через промис (async/await)...');
  manager.readFile('hybrid1.txt')
    .then(content => {
      console.log(`  Содержимое: "${content}"`);
      
      // 3. Удаление через промис
      console.log('\n3. Удаление файла через промис...');
      return manager.deleteFile('hybrid1.txt');
    })
    .then(() => {
      console.log('  Файл удалён');
      console.log('\n  Гибридный подход работает отлично!');
    })
    .catch(err => console.error('Ошибка:', err.message));
});
