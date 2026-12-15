const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

const GROUP = 'ББМО-01-23';
const STUDENT = 'Шингель Милана';
const VARIANT = 22;
const CONTACTS = {
  email: 'm.shingel@example.com',
  telegram: '@milana_shingel_lab'
};

const routes = [
  { path: '/', description: 'Главная страница с информацией о лабораторной работе' },
  { path: '/about', description: 'Информация о разработчике' },
  { path: '/contacts', description: 'Контактная информация' }
];

function layout(title, content) {
  return `
<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; line-height: 1.5; }
    h1 { color: #2c3e50; }
    a { color: #2980b9; }
    .box { background: #f4f6f7; padding: 15px; border-radius: 8px; }
  </style>
</head>
<body>
  ${content}
  <p><a href="/">На главную</a></p>
</body>
</html>`;
}

app.get('/', (req, res) => {
  const now = new Date().toLocaleString('ru-RU');
  const routeList = routes
    .map((route) => `<li><a href="${route.path}">${route.path}</a> — ${route.description}</li>`)
    .join('');

  res.send(layout('Лабораторная работа №16', `
    <h1>Лабораторная работа №16</h1>
    <div class="box">
      <p><strong>Группа:</strong> ${GROUP}</p>
      <p><strong>Вариант:</strong> ${VARIANT}</p>
      <p><strong>Студент:</strong> ${STUDENT}</p>
      <p><strong>Текущая дата и время:</strong> ${now}</p>
      <p>Добро пожаловать! Это простой сервер на Express.js.</p>
    </div>
    <h2>Доступные маршруты</h2>
    <ul>${routeList}</ul>
  `));
});

app.get('/about', (req, res) => {
  res.send(layout('О разработчике', `
    <h1>Информация о разработчике</h1>
    <div class="box">
      <p><strong>ФИО:</strong> ${STUDENT}</p>
      <p><strong>Группа:</strong> ${GROUP}</p>
      <p><strong>Вариант:</strong> ${VARIANT}</p>
      <p>Лабораторная работа №16: исследование методов создания простого сервера с использованием Express.js.</p>
    </div>
  `));
});

app.get('/contacts', (req, res) => {
  res.send(layout('Контакты', `
    <h1>Контактная информация</h1>
    <div class="box">
      <p><strong>Email:</strong> ${CONTACTS.email}</p>
      <p><strong>Telegram:</strong> ${CONTACTS.telegram}</p>
      <p><strong>Группа:</strong> ${GROUP}</p>
    </div>
  `));
});

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});
