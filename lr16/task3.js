const express = require('express');
const compression = require('compression');

const app = express();
const PORT = process.env.PORT || 3000;

function fmt(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

// Middleware логирования
app.use((req, res, next) => {
  const start = Date.now();
  const startStr = fmt(new Date(start));

  res.on('finish', () => {
    const end = Date.now();
    const endStr = fmt(new Date(end));
    console.log(`[${startStr}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${end - start}ms (окончание ${endStr})`);
  });

  next();
});

// Middleware сжатия (gzip/deflate)
app.use(compression());

// Middleware ограничения скорости: не более 100 запросов в минуту с IP
const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 100;
const requests = new Map();

app.use((req, res, next) => {
  const key = req.ip;
  const now = Date.now();
  let record = requests.get(key);

  if (!record || now - record.start >= WINDOW_MS) {
    record = { start: now, count: 0 };
    requests.set(key, record);
  }

  record.count += 1;
  const remaining = Math.max(0, MAX_REQUESTS - record.count);
  const reset = Math.ceil((record.start + WINDOW_MS - now) / 1000);

  res.set('RateLimit-Limit', String(MAX_REQUESTS));
  res.set('RateLimit-Remaining', String(remaining));
  res.set('RateLimit-Reset', String(reset));

  if (record.count > MAX_REQUESTS) {
    return res.status(429).json({ error: 'Too Many Requests', status: 429 });
  }

  next();
});

app.use(express.json());

// Простые маршруты для демонстрации логирования
app.get('/', (req, res) => {
  res.json({ message: 'Сервер работает' });
});

app.get('/books', (req, res) => {
  res.json([
    { id: 1, title: 'Война и мир', author: 'Толстой', year: 1869 },
    { id: 2, title: 'Мастер и Маргарита', author: 'Булгаков', year: 1967 }
  ]);
});

// Тестирование ошибок
app.get('/error', () => {
  throw new Error('Тестовая синхронная ошибка');
});

app.get('/async-error', async () => {
  throw new Error('Тестовая асинхронная ошибка');
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Маршрут не найден', status: 404 });
});

// Централизованный обработчик ошибок
app.use((err, req, res, next) => {
  const status = err.status || 500;
  console.error('Ошибка:', err.message);
  res.status(status).json({
    error: err.message || 'Внутренняя ошибка сервера',
    status
  });
});

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});
