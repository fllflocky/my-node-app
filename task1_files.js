const fs = require('fs').promises;
const path = require('path');

const VARIANT = 22;
const FILE_NAME = `student_${VARIANT}.txt`;

async function main() {
  const filePath = path.join(__dirname, FILE_NAME);

  try {
    // 1. Формируем содержимое
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const books = [
      '1. "Война и мир" - Л. Толстой',
      '2. "Преступление и наказание" - Ф. Достоевский',
      '3. "Мастер и Маргарита" - М. Булгаков',
      '4. "1984" - Дж. Оруэлл',
      '5. "Гарри Поттер" - Дж. Роулинг'
    ];

    const contentLines = [
      `Студент: Шингель Милана`,
      `Группа: 478`,
      `Вариант: ${VARIANT}`,
      `Дата: ${now}`,
      `Любимые книги:`,
      ...books
    ];

    // 2. Записываем базовую информацию
    await fs.writeFile(filePath, contentLines.join('\n'), 'utf8');
    console.log(`Создан файл: ${FILE_NAME}`);

    // 3. Считаем количество строк
    const linesCount = contentLines.length;

    // 4. Добавляем строку с количеством записей
    await fs.appendFile(filePath, `\nКоличество записей: ${linesCount}`, 'utf8');

    // 5. Читаем файл и выводим содержимое
    const data = await fs.readFile(filePath, 'utf8');
    console.log('\nСодержимое файла:');
    console.log(data);

  } catch (err) {
    console.error('Ошибка:', err.message);
  }
}

main();
