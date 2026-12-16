const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

let books = [
  { id: 1, title: 'Война и мир', author: 'Толстой', year: 1869 },
  { id: 2, title: 'Преступление и наказание', author: 'Достоевский', year: 1866 }
];
let nextId = 3;

function isValidBook(body, partial = false) {
  const hasTitle = body && body.title !== undefined;
  const hasAuthor = body && body.author !== undefined;
  const hasYear = body && body.year !== undefined;

  if (!partial && (!hasTitle || !hasAuthor || !hasYear)) return false;
  if (hasTitle && String(body.title).trim() === '') return false;
  if (hasAuthor && String(body.author).trim() === '') return false;
  if (hasYear) {
    const year = Number(body.year);
    if (!Number.isInteger(year) || year < 1 || year > new Date().getFullYear()) return false;
  }
  return true;
}

// GET /api/books - список всех книг
app.get('/api/books', (req, res) => {
  res.json(books);
});

// GET /api/books/search - поиск книг по автору
app.get('/api/books/search', (req, res) => {
  const author = String(req.query.author || '').trim().toLowerCase();
  if (!author) {
    return res.status(400).json({ error: 'Укажите параметр author', status: 400 });
  }
  const result = books.filter((book) => book.author.toLowerCase().includes(author));
  res.json(result);
});

// GET /api/books/:id - конкретная книга
app.get('/api/books/:id', (req, res) => {
  const id = Number(req.params.id);
  const book = books.find((item) => item.id === id);
  if (!book) {
    return res.status(404).json({ error: 'Книга не найдена', status: 404 });
  }
  res.json(book);
});

// POST /api/books - добавить книгу
app.post('/api/books', (req, res) => {
  if (!isValidBook(req.body)) {
    return res.status(400).json({ error: 'Некорректные данные: нужны title, author, year', status: 400 });
  }
  const newBook = {
    id: nextId++,
    title: String(req.body.title).trim(),
    author: String(req.body.author).trim(),
    year: Number(req.body.year)
  };
  books.push(newBook);
  res.status(201).json(newBook);
});

// PUT /api/books/:id - обновить книгу
app.put('/api/books/:id', (req, res) => {
  const id = Number(req.params.id);
  const book = books.find((item) => item.id === id);
  if (!book) {
    return res.status(404).json({ error: 'Книга не найдена', status: 404 });
  }
  if (!isValidBook(req.body, true)) {
    return res.status(400).json({ error: 'Некорректные данные книги', status: 400 });
  }
  if (req.body.title !== undefined) book.title = String(req.body.title).trim();
  if (req.body.author !== undefined) book.author = String(req.body.author).trim();
  if (req.body.year !== undefined) book.year = Number(req.body.year);
  res.json(book);
});

// DELETE /api/books/:id - удалить книгу
app.delete('/api/books/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = books.findIndex((item) => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Книга не найдена', status: 404 });
  }
  books.splice(index, 1);
  res.json({ message: 'Книга удалена' });
});

// Обработка ошибок (в том числе невалидный JSON)
app.use((err, req, res, next) => {
  res.status(err.status || 400).json({
    error: err.type === 'entity.parse.failed' ? 'Некорректный JSON' : (err.message || 'Ошибка запроса'),
    status: err.status || 400
  });
});

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});
