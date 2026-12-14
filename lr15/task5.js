const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');

const app = new Koa();
const router = new Router();
const PORT = 3000;

app.use(bodyParser());

// Middleware обработки ошибок
app.use(async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    ctx.status = err.status || 500;
    ctx.body = { error: err.message || 'Внутренняя ошибка сервера', status: ctx.status };
  }
});

// Middleware логирования
app.use(async (ctx, next) => {
  const start = Date.now();
  await next();
  const ms = Date.now() - start;
  const time = new Date().toLocaleString('ru-RU');
  console.log(`[${time}] ${ctx.method} ${ctx.url} - ${ms}ms`);
});

// 1. Генерация данных на основе номера группы 478
function generateStudents() {
  const firstNames = [
    'Алексей', 'Анна', 'Иван', 'Мария', 'Петр', 'Елена', 'Дмитрий', 'Ольга', 'Сергей', 'Наталья',
    'Андрей', 'Татьяна', 'Никита', 'Екатерина', 'Александр', 'Ирина', 'Максим', 'Светлана', 'Владимир', 'Юлия'
  ];
  const lastNames = [
    'Иванов', 'Петров', 'Сидоров', 'Смирнов', 'Кузнецов', 'Попов', 'Васильев', 'Соколов', 'Михайлов', 'Новиков',
    'Федоров', 'Морозов', 'Волков', 'Алексеев', 'Лебедев', 'Семенов', 'Егоров', 'Павлов', 'Козлов', 'Степанов'
  ];
  const groups = ['478', '479', '480'];

  const students = [];
  // Используем цифры из номера группы 478 (4, 78) для детерминированной генерации
  const groupSeedA = 4;
  const groupSeedB = 78;

  for (let i = 0; i < 50; i++) {
    const firstName = firstNames[(i + groupSeedA) % firstNames.length];
    const lastName = lastNames[(i * 2 + groupSeedB) % lastNames.length];
    const group = groups[(i + groupSeedA) % groups.length];
    const course = ((i + groupSeedB) % 4) + 1; // 1-4
    students.push({
      id: i + 1,
      name: `${lastName} ${firstName}`,
      group,
      course
    });
  }
  return students;
}

let students = generateStudents();
let nextId = students.length + 1;

// 2-4. GET /students с пагинацией, сортировкой и поиском
router.get('/students', (ctx) => {
  let result = [...students];

  // Поиск по имени (регистронезависимый)
  const { search, sort } = ctx.query;
  if (search) {
    const q = String(search).toLowerCase();
    result = result.filter((s) => s.name.toLowerCase().includes(q));
  }

  // Сортировка
  if (sort === 'name') {
    result.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  } else if (sort === '-name') {
    result.sort((a, b) => b.name.localeCompare(a.name, 'ru'));
  } else if (sort === 'course') {
    result.sort((a, b) => a.course - b.course);
  }

  const total = result.length;
  const limit = ctx.query.limit !== undefined ? Number(ctx.query.limit) : 10;
  const offset = ctx.query.offset !== undefined ? Number(ctx.query.offset) : 0;

  const paged = result.slice(offset, offset + limit);

  ctx.body = {
    total,
    limit,
    offset,
    data: paged
  };
});

// GET /students/:id - один студент
router.get('/students/:id', (ctx) => {
  const id = Number(ctx.params.id);
  const student = students.find((s) => s.id === id);
  if (!student) {
    ctx.status = 404;
    ctx.body = { error: 'Студент не найден' };
    return;
  }
  ctx.body = student;
});

// POST /students - добавить студента
router.post('/students', (ctx) => {
  const { name, group, course } = ctx.request.body || {};
  if (!name || !group || course === undefined || String(name).trim() === '' || String(group).trim() === '') {
    ctx.status = 400;
    ctx.body = { error: 'Некорректные данные: обязательные поля name, group, course' };
    return;
  }
  const courseNum = Number(course);
  if (Number.isNaN(courseNum) || courseNum < 1 || courseNum > 6) {
    ctx.status = 400;
    ctx.body = { error: 'Поле course должно быть числом от 1 до 6' };
    return;
  }
  const newStudent = { id: nextId++, name: String(name).trim(), group: String(group).trim(), course: courseNum };
  students.push(newStudent);
  ctx.status = 201;
  ctx.body = newStudent;
});

// PUT /students/:id - обновить студента
router.put('/students/:id', (ctx) => {
  const id = Number(ctx.params.id);
  const student = students.find((s) => s.id === id);
  if (!student) {
    ctx.status = 404;
    ctx.body = { error: 'Студент не найден' };
    return;
  }
  const { name, group, course } = ctx.request.body || {};
  if (name !== undefined) {
    if (String(name).trim() === '') {
      ctx.status = 400;
      ctx.body = { error: 'Имя не может быть пустым' };
      return;
    }
    student.name = String(name).trim();
  }
  if (group !== undefined) {
    if (String(group).trim() === '') {
      ctx.status = 400;
      ctx.body = { error: 'Группа не может быть пустой' };
      return;
    }
    student.group = String(group).trim();
  }
  if (course !== undefined) {
    const courseNum = Number(course);
    if (Number.isNaN(courseNum) || courseNum < 1 || courseNum > 6) {
      ctx.status = 400;
      ctx.body = { error: 'Поле course должно быть числом от 1 до 6' };
      return;
    }
    student.course = courseNum;
  }
  ctx.body = student;
});

// DELETE /students/:id - удалить студента
router.delete('/students/:id', (ctx) => {
  const id = Number(ctx.params.id);
  const index = students.findIndex((s) => s.id === id);
  if (index === -1) {
    ctx.status = 404;
    ctx.body = { error: 'Студент не найден' };
    return;
  }
  students.splice(index, 1);
  ctx.body = { message: 'Студент удалён' };
});

app.use(router.routes());
app.use(router.allowedMethods());

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
  console.log(`Сгенерировано студентов: ${students.length}`);
});
