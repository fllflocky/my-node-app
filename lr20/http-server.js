const http = require('http');

const PORT = process.env.PORT || 3000;
const GROUP = 'ББМО-01-23';
const GROUP_HEADER = 'BBMO-01-23';
const STUDENT = 'Шингель Милана';

function sendHtml(res, statusCode, title, body) {
  res.writeHead(statusCode, {
    'Content-Type': 'text/html; charset=utf-8',
    'X-Group': GROUP_HEADER
  });
  res.end(`<!DOCTYPE html>
<html lang="ru">
<head><meta charset="UTF-8"><title>${title}</title></head>
<body>
  <h1>${title}</h1>
  ${body}
</body>
</html>`);
}

const server = http.createServer((req, res) => {
  const url = req.url;

  res.on('finish', () => {
    const time = new Date().toLocaleString('ru-RU');
    console.log(`[${time}] ${req.method} ${url} ${res.statusCode}`);
  });

  if (req.method === 'GET' && url === '/') {
    return sendHtml(res, 200, 'Лабораторная работа №20', `
      <p>Группа: ${GROUP}</p>
      <p>Метод: ${req.method}</p>
      <p>URL: ${req.url}</p>
    `);
  }

  if (req.method === 'GET' && url === '/about') {
    return sendHtml(res, 200, 'О студенте', `
      <p>Группа: ${GROUP}</p>
      <p>Студент: ${STUDENT}</p>
    `);
  }

  return sendHtml(res, 404, '404 Not Found', `
    <p>Путь ${url} не найден</p>
  `);
});

server.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});
