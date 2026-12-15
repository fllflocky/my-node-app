const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const LOG_FILE = path.join(__dirname, 'operations.log');

app.use(express.json());

// Логирование всех операций в файл
app.use('/api/books', (req, res, next) => {
  res.on('finish', () => {
    const line = `[${new Date().toLocaleString('ru-RU')}] ${req.method} ${req.originalUrl} ${res.statusCode}\n`;
    fs.appendFileSync(LOG_FILE, line, 'utf8');
  });
  next();
});

let books = [
  { id: 1, title: 'Война и мир', author: 'Толстой', year: 1869, genre: 'роман' },
  { id: 2, title: 'Мастер и Маргарита', author: 'Булгаков', year: 1967, genre: 'роман' },
  { id: 3, title: 'Евгений Онегин', author: 'Пушкин', year: 1833, genre: 'роман в стихах' }
];
let nextId = 4;

function validateBook(body, partial = false) {
  if (!body || typeof body !== 'object') return false;
  const hasTitle = body.title !== undefined;
  const hasAuthor = body.author !== undefined;
  const hasYear = body.year !== undefined;

  if (!partial && (!hasTitle || !hasAuthor || !hasYear)) return false;
  if (hasTitle && String(body.title).trim() === '') return false;
  if (hasAuthor && String(body.author).trim() === '') return false;
  if (body.genre !== undefined && String(body.genre).trim() === '') return false;
  if (hasYear) {
    const year = Number(body.year);
    if (!Number.isInteger(year) || year < 1 || year > new Date().getFullYear()) return false;
  }
  return true;
}

function isDuplicate(title, author, exceptId) {
  const t = String(title).trim().toLowerCase();
  const a = String(author).trim().toLowerCase();
  return books.some((book) =>
    book.id !== exceptId &&
    book.title.toLowerCase() === t &&
    book.author.toLowerCase() === a
  );
}

// Статистика
app.get('/api/books/stats', (req, res) => {
  const byAuthor = {};
  const byGenre = {};
  let oldest = books[0] ? books[0].year : null;
  let newest = books[0] ? books[0].year : null;

  books.forEach((book) => {
    byAuthor[book.author] = (byAuthor[book.author] || 0) + 1;
    byGenre[book.genre] = (byGenre[book.genre] || 0) + 1;
    if (book.year < oldest) oldest = book.year;
    if (book.year > newest) newest = book.year;
  });

  res.json({
    total: books.length,
    byAuthor,
    byGenre,
    oldestYear: oldest,
    newestYear: newest
  });
});

// GET /api/books с фильтрацией, пагинацией, сортировкой и поиском
app.get('/api/books', (req, res) => {
  let result = [...books];

  const { author, year, yearFrom, yearTo, search, sort } = req.query;

  if (author) {
    const value = String(author).toLowerCase();
    result = result.filter((book) => book.author.toLowerCase().includes(value));
  }
  if (year !== undefined) {
    const value = Number(year);
    result = result.filter((book) => book.year === value);
  }
  if (yearFrom !== undefined) {
    const from = Number(yearFrom);
    result = result.filter((book) => book.year >= from);
  }
  if (yearTo !== undefined) {
    const to = Number(yearTo);
    result = result.filter((book) => book.year <= to);
  }
  if (search) {
    const value = String(search).toLowerCase();
    result = result.filter((book) =>
      book.title.toLowerCase().includes(value) || book.author.toLowerCase().includes(value)
    );
  }

  if (sort === 'title') result.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  if (sort === '-title') result.sort((a, b) => b.title.localeCompare(a.title, 'ru'));
  if (sort === 'year') result.sort((a, b) => a.year - b.year);
  if (sort === '-year') result.sort((a, b) => b.year - a.year);

  const total = result.length;
  const limit = req.query.limit !== undefined ? Math.max(1, Number(req.query.limit)) : 10;
  const page = req.query.page !== undefined ? Math.max(1, Number(req.query.page)) : 1;
  const start = (page - 1) * limit;
  const data = result.slice(start, start + limit);

  res.json({ total, page, limit, data });
});

// POST /api/books
app.post('/api/books', (req, res) => {
  if (!validateBook(req.body)) {
    return res.status(400).json({ error: 'Некорректные данные книги', status: 400 });
  }
  if (isDuplicate(req.body.title, req.body.author)) {
    return res.status(400).json({ error: 'Такая книга уже есть (название + автор)', status: 400 });
  }
  const newBook = {
    id: nextId++,
    title: String(req.body.title).trim(),
    author: String(req.body.author).trim(),
    year: Number(req.body.year),
    genre: req.body.genre ? String(req.body.genre).trim() : 'не указан'
  };
  books.push(newBook);
  res.status(201).json(newBook);
});

// GET /api/books/:id
app.get('/api/books/:id', (req, res) => {
  const id = Number(req.params.id);
  const book = books.find((item) => item.id === id);
  if (!book) {
    return res.status(404).json({ error: 'Книга не найдена', status: 404 });
  }
  res.json(book);
});

// PUT /api/books/:id
app.put('/api/books/:id', (req, res) => {
  const id = Number(req.params.id);
  const book = books.find((item) => item.id === id);
  if (!book) {
    return res.status(404).json({ error: 'Книга не найдена', status: 404 });
  }
  if (!validateBook(req.body, true)) {
    return res.status(400).json({ error: 'Некорректные данные книги', status: 400 });
  }
  const title = req.body.title !== undefined ? String(req.body.title).trim() : book.title;
  const author = req.body.author !== undefined ? String(req.body.author).trim() : book.author;
  if (isDuplicate(title, author, id)) {
    return res.status(400).json({ error: 'Такая книга уже есть (название + автор)', status: 400 });
  }
  if (req.body.title !== undefined) book.title = title;
  if (req.body.author !== undefined) book.author = author;
  if (req.body.year !== undefined) book.year = Number(req.body.year);
  if (req.body.genre !== undefined) book.genre = String(req.body.genre).trim();
  res.json(book);
});

// DELETE /api/books/:id
app.delete('/api/books/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = books.findIndex((item) => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Книга не найдена', status: 404 });
  }
  books.splice(index, 1);
  res.json({ message: 'Книга удалена' });
});

app.use((err, req, res, next) => {
  res.status(err.status || 400).json({
    error: err.type === 'entity.parse.failed' ? 'Некорректный JSON' : (err.message || 'Ошибка запроса'),
    status: err.status || 400
  });
});

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
  console.log(`Лог операций: ${LOG_FILE}`);
});
