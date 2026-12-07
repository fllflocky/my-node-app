const fs = require('fs').promises;

async function main() {
  const text = "Студент: Шингель Милана\nГруппа: 478\nВариант: 22\nДата: " + new Date().toLocaleString() + "\nКниги:\n1. Война и мир\n2. Преступление и наказание\n3. Мастер и Маргарита\n4. 1984\n5. Гарри Поттер";
  await fs.writeFile('student_22.txt', text, 'utf8');
  const data = await fs.readFile('student_22.txt', 'utf8');
  console.log(data);
  console.log('\nКоличество записей: ' + data.split('\n').length);
}
main();
