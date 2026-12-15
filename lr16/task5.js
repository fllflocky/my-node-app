const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const Joi = require('joi');
const swaggerUi = require('swagger-ui-express');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'lr16_secret_key';
const GROUP = 'ББМО-01-23';
const CACHE_TTL = 5 * 60 * 1000;
const ISBN_PATTERN = /^978-5-\d{2}-\d{6}-\d$/;

app.use(express.json());
app.use(express.text({ type: 'text/csv' }));

// ---------------------------------------------------------------------------
// 1. Генерация данных на основе номера группы ББМО-01-23
// ---------------------------------------------------------------------------

const titles = [
  'Война и мир', 'Мастер и Маргарита', 'Преступление и наказание', 'Евгений Онегин',
  'Герой нашего времени', 'Одиссея', 'Илиада', 'Фауст', 'Гамлет', 'Дон Кихот',
  'Тысяча и одна ночь', 'Божественная комедия', 'Сто лет одиночества', 'Улисс',
  'В поисках утраченного времени', 'Анна Каренина', 'Отцы и дети', 'Бесы',
  'Мёртвые души', 'Кавказский пленник'
];
const authors = [
  'Толстой', 'Булгаков', 'Достоевский', 'Пушкин', 'Лермонтов', 'Гомер', 'Гёте',
  'Шекспир', 'Сервантес', 'Харун аль-Рашид', 'Данте', 'Маркес', 'Джойс', 'Пруст',
  'Тургенев', 'Солженицын', 'Гоголь', 'Чехов', 'Ахматова', 'Паустовский'
];
const genres = ['роман', 'поэзия', 'драма', 'фантастика', 'классика'];
const groups = ['ББМО-01-23', 'ББМО-02-23', 'ББМО-03-23'];

const groupDigits = GROUP.replace(/\D/g, '');
const seedA = Number(groupDigits.slice(0, 2)) || 1;
const seedB = Number(groupDigits.slice(2)) || 23;

function makeIsbn(index) {
  const core = String(index + 1).padStart(6, '0');
  const digits = `${String(seedA).padStart(2, '0')}${core}`;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    sum += Number(digits[i]) * (i % 2 === 0 ? 1 : 3);
  }
  const check = (10 - (sum % 10)) % 10;
  return `978-5-${String(seedA).padStart(2, '0')}-${core}-${check}`;
}

function generateBooks() {
  const result = [];
  for (let i = 0; i < 100; i++) {
    result.push({
      id: i + 1,
      title: titles[(i + seedA) % titles.length],
      author: authors[(i * 2 + seedB) % authors.length],
      year: 1800 + ((i * 7 + seedB) % 225),
      genre: genres[(i + seedA) % genres.length],
      isbn: makeIsbn(i),
      available: (i + seedB) % 4 !== 0,
      group: groups[(i + seedA) % groups.length],
      reviews: []
    });
  }
  return result;
}

let books = generateBooks();
let nextId = books.length + 1;

// ---------------------------------------------------------------------------
// 2. Аутентификация и авторизация (JWT)
// ---------------------------------------------------------------------------

const users = [];

const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(4).required(),
  name: Joi.string().trim().min(1).required(),
  role: Joi.string().valid('user', 'admin').default('user')
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(4).required()
});

const bookSchema = Joi.object({
  title: Joi.string().trim().min(1).required(),
  author: Joi.string().trim().min(1).required(),
  year: Joi.number().integer().min(1).max(new Date().getFullYear()).required(),
  genre: Joi.string().trim().min(1),
  isbn: Joi.string().pattern(ISBN_PATTERN),
  available: Joi.boolean()
});

const bookPatchSchema = Joi.object({
  title: Joi.string().trim().min(1),
  author: Joi.string().trim().min(1),
  year: Joi.number().integer().min(1).max(new Date().getFullYear()),
  genre: Joi.string().trim().min(1),
  isbn: Joi.string().pattern(ISBN_PATTERN),
  available: Joi.boolean()
});

const reviewSchema = Joi.object({
  user: Joi.string().trim().min(1).required(),
  text: Joi.string().trim().min(1).required(),
  rating: Joi.number().integer().min(1).max(5).required()
});

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function validate(schema, body, res) {
  const { error, value } = schema.validate(body || {}, { abortEarly: false, stripUnknown: true });
  if (error) {
    res.status(400).json({
      error: 'Некорректные данные',
      details: error.details.map((item) => item.message),
      status: 400
    });
    return null;
  }
  return value;
}

app.post('/auth/register', (req, res) => {
  const value = validate(registerSchema, req.body, res);
  if (!value) return;

  if (users.some((user) => user.email === value.email)) {
    return res.status(400).json({ error: 'Пользователь уже существует', status: 400 });
  }

  users.push({
    email: value.email,
    passwordHash: hashPassword(value.password),
    name: value.name,
    role: value.role
  });

  res.status(201).json({ message: 'Пользователь зарегистрирован' });
});

app.post('/auth/login', (req, res) => {
  const value = validate(loginSchema, req.body, res);
  if (!value) return;

  const user = users.find((item) =>
    item.email === value.email && item.passwordHash === hashPassword(value.password)
  );

  if (!user) {
    return res.status(401).json({ error: 'Неверный email или пароль', status: 401 });
  }

  const token = jwt.sign(
    { email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  res.json({ token, role: user.role });
});

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Требуется JWT токен', status: 401 });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Недействительный или просроченный токен', status: 401 });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Только для администраторов', status: 403 });
  }
  next();
}

app.get('/api/admin/users', authenticate, adminOnly, (req, res) => {
  res.json(users.map(({ email, name, role }) => ({ email, name, role })));
});

// ---------------------------------------------------------------------------
// 7. Кэширование GET-запросов (in-memory, 5 минут)
// ---------------------------------------------------------------------------

const cache = new Map();

function getCached(key) {
  const record = cache.get(key);
  if (!record || Date.now() - record.time > CACHE_TTL) {
    cache.delete(key);
    return null;
  }
  return record.value;
}

function setCached(key, value) {
  cache.set(key, { time: Date.now(), value });
}

function clearCache() {
  cache.clear();
}

// Все маршруты /api/books защищены JWT
app.use('/api/books', authenticate);

// ---------------------------------------------------------------------------
// 4. Расширенные возможности
// ---------------------------------------------------------------------------

function csvEscape(value) {
  const str = String(value);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function parseCsvLine(line) {
  return line.split(',').map((cell) => cell.trim().replace(/^"|"$/g, ''));
}

app.get('/api/books/export', (req, res) => {
  if (req.query.format === 'csv') {
    const header = 'title,author,year,genre,isbn,available\n';
    const rows = books
      .map((book) => [
        book.title, book.author, book.year, book.genre, book.isbn, book.available
      ].map(csvEscape).join(','))
      .join('\n');
    return res.type('text/csv').send(header + rows);
  }
  res.json(books);
});

app.post('/api/books/import', adminOnly, (req, res) => {
  const text = String(req.body || '').trim();
  if (!text) {
    return res.status(400).json({ error: 'CSV-файл пуст', status: 400 });
  }

  const [header, ...lines] = text.split(/\r?\n/).filter(Boolean);
  if (!header || !header.toLowerCase().includes('title')) {
    return res.status(400).json({ error: 'В CSV отсутствует колонка title', status: 400 });
  }

  const added = [];
  for (const line of lines) {
    const [title, author, year, genre] = parseCsvLine(line);
    const value = validate(bookSchema, { title, author, year: Number(year), genre }, res);
    if (!value) return;

    const book = {
      id: nextId++,
      title: value.title,
      author: value.author,
      year: value.year,
      genre: value.genre || 'не указан',
      isbn: makeIsbn(nextId + 100),
      available: true,
      group: GROUP,
      reviews: []
    };
    books.push(book);
    added.push(book);
  }

  clearCache();
  res.status(201).json({ imported: added.length, books: added });
});

app.get('/api/books/recommendations', (req, res) => {
  const genre = String(req.query.genre || '').trim().toLowerCase();
  if (!genre) {
    return res.status(400).json({ error: 'Укажите параметр genre', status: 400 });
  }
  const result = books.filter((book) => book.genre.toLowerCase().includes(genre)).slice(0, 10);
  res.json(result);
});

app.get('/api/books/available', (req, res) => {
  res.json(books.filter((book) => book.available));
});

app.get('/api/books/search', (req, res) => {
  const author = String(req.query.author || '').trim().toLowerCase();
  if (!author) {
    return res.status(400).json({ error: 'Укажите параметр author', status: 400 });
  }
  res.json(books.filter((book) => book.author.toLowerCase().includes(author)));
});

// ---------------------------------------------------------------------------
// 3. CRUD операции с расширенной функциональностью
// ---------------------------------------------------------------------------

app.get('/api/books', (req, res) => {
  const key = req.originalUrl;
  const cached = getCached(key);
  if (cached) {
    return res.json({ ...cached, fromCache: true });
  }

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
  const data = result.slice((page - 1) * limit, (page - 1) * limit + limit);

  const payload = { total, page, limit, data };
  setCached(key, payload);
  res.json(payload);
});

app.post('/api/books', adminOnly, (req, res) => {
  const value = validate(bookSchema, req.body, res);
  if (!value) return;

  const duplicate = books.some((book) =>
    book.title.toLowerCase() === value.title.toLowerCase() &&
    book.author.toLowerCase() === value.author.toLowerCase()
  );
  if (duplicate) {
    return res.status(400).json({ error: 'Такая книга уже есть (название + автор)', status: 400 });
  }

  const book = {
    id: nextId++,
    title: value.title,
    author: value.author,
    year: value.year,
    genre: value.genre || 'не указан',
    isbn: value.isbn || makeIsbn(nextId + 100),
    available: value.available !== undefined ? value.available : true,
    group: GROUP,
    reviews: []
  };
  books.push(book);
  clearCache();
  res.status(201).json(book);
});

app.post('/api/books/:id/reviews', (req, res) => {
  const id = Number(req.params.id);
  const book = books.find((item) => item.id === id);
  if (!book) {
    return res.status(404).json({ error: 'Книга не найдена', status: 404 });
  }

  const value = validate(reviewSchema, req.body, res);
  if (!value) return;

  const review = { ...value, date: new Date().toLocaleString('ru-RU') };
  book.reviews.push(review);
  clearCache();
  res.status(201).json(review);
});

app.get('/api/books/:id', (req, res) => {
  const id = Number(req.params.id);
  const book = books.find((item) => item.id === id);
  if (!book) {
    return res.status(404).json({ error: 'Книга не найдена', status: 404 });
  }
  res.json(book);
});

app.put('/api/books/:id', (req, res) => {
  const id = Number(req.params.id);
  const book = books.find((item) => item.id === id);
  if (!book) {
    return res.status(404).json({ error: 'Книга не найдена', status: 404 });
  }

  const value = validate(bookPatchSchema, req.body, res);
  if (!value) return;

  Object.assign(book, value);
  clearCache();
  res.json(book);
});

app.delete('/api/books/:id', adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const index = books.findIndex((item) => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Книга не найдена', status: 404 });
  }
  books.splice(index, 1);
  clearCache();
  res.json({ message: 'Книга удалена' });
});

// ---------------------------------------------------------------------------
// 5. Документация API (Swagger)
// ---------------------------------------------------------------------------

const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'ЛР16 — Library REST API',
    version: '1.0.0',
    description: `Вариант 22. Группа ${GROUP}. Все маршруты /api/books требуют JWT.`
  },
  servers: [{ url: `http://localhost:${PORT}` }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    }
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/auth/register': {
      post: { summary: 'Регистрация пользователя', security: [], responses: { 201: { description: 'Зарегистрирован' } } }
    },
    '/auth/login': {
      post: { summary: 'Вход и получение JWT', security: [], responses: { 200: { description: 'JWT токен' } } }
    },
    '/api/books': {
      get: { summary: 'Список книг с фильтрами, пагинацией, сортировкой и поиском', responses: { 200: { description: 'Список книг' } } },
      post: { summary: 'Добавить книгу (только admin)', responses: { 201: { description: 'Книга добавлена' } } }
    },
    '/api/books/{id}': {
      get: { summary: 'Книга по ID с отзывами', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Книга' }, 404: { description: 'Не найдена' } } },
      put: { summary: 'Обновить книгу', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Обновлена' } } },
      delete: { summary: 'Удалить книгу (только admin)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Удалена' } } }
    },
    '/api/books/{id}/reviews': {
      post: { summary: 'Добавить отзыв', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 201: { description: 'Отзыв добавлен' } } }
    },
    '/api/books/search': {
      get: { summary: 'Поиск по автору', parameters: [{ name: 'author', in: 'query', schema: { type: 'string' } }], responses: { 200: { description: 'Найденные книги' } } }
    },
    '/api/books/export': {
      get: { summary: 'Экспорт книг в JSON или CSV (?format=csv)', responses: { 200: { description: 'Экспорт' } } }
    },
    '/api/books/import': {
      post: { summary: 'Импорт книг из CSV (только admin)', responses: { 201: { description: 'Импортировано' } } }
    },
    '/api/books/recommendations': {
      get: { summary: 'Рекомендации по жанру (?genre=роман)', responses: { 200: { description: 'Рекомендации' } } }
    },
    '/api/books/available': {
      get: { summary: 'Доступные книги', responses: { 200: { description: 'Список доступных книг' } } }
    },
    '/api/admin/users': {
      get: { summary: 'Список пользователей (только admin)', responses: { 200: { description: 'Пользователи' } } }
    }
  }
};

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use((req, res) => {
  res.status(404).json({ error: 'Маршрут не найден', status: 404 });
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Внутренняя ошибка сервера',
    status
  });
});

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
  console.log(`Документация: http://localhost:${PORT}/api-docs`);
  console.log(`Сгенерировано книг: ${books.length}`);
  console.log(`Для admin при регистрации укажите role: "admin"`);
});
