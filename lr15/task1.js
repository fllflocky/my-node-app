const Koa = require('koa');

const app = new Koa();
const PORT = 3000;

app.use(async (ctx) => {
  const now = new Date().toLocaleString('ru-RU');
  ctx.type = 'html';
  ctx.body = `
<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <title>Лабораторная работа №15</title>
</head>
<body>
  <h1>Лабораторная работа №15</h1>
  <p><strong>Группа:</strong> 478</p>
  <p><strong>Текущая дата и время:</strong> ${now}</p>
  <p>Добро пожаловать! Это простой сервер на Koa.js.</p>
</body>
</html>`;
});

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});
