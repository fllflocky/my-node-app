'use strict';

const Router = require('@koa/router');
const multer = require('@koa/multer');
const path = require('path');
const fs = require('fs');
const ctrl = require('../controllers/userController');
const validate = require('../middleware/validate');
const { authMiddleware, requireRole, requireSelfOrAdmin } = require('../middleware/auth');
const { createUserSchema, updateUserSchema, listUsersQuerySchema, searchQuerySchema } = require('../utils/validation');

const uploadDir = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
});

const router = new Router({ prefix: '/api/users' });

/**
 * @openapi
 * /api/users:
 *   get:
 *     summary: Список пользователей
 *     tags: [Users]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *       - in: query
 *         name: sort
 *         schema: { type: string, example: "-created_at" }
 *       - in: query
 *         name: group_name
 *         schema: { type: string, example: "ББМО-01-23" }
 *       - in: query
 *         name: course
 *         schema: { type: integer }
 *       - in: query
 *         name: age_min
 *         schema: { type: integer }
 *       - in: query
 *         name: age_max
 *         schema: { type: integer }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Список пользователей
 */
router.get('/', validate(listUsersQuerySchema, 'query'), ctrl.listUsers);

/**
 * @openapi
 * /api/users/search:
 *   get:
 *     summary: Поиск пользователей
 *     tags: [Users]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Результаты поиска
 */
router.get('/search', validate(searchQuerySchema, 'query'), ctrl.searchUsers);

/**
 * @openapi
 * /api/users/stats:
 *   get:
 *     summary: Статистика пользователей
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: Статистика
 */
router.get('/stats', ctrl.getStats);

/**
 * @openapi
 * /api/users/export:
 *   get:
 *     summary: Экспорт пользователей (CSV/JSON)
 *     tags: [Users]
 *     parameters:
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [csv, json], default: csv }
 *     responses:
 *       200:
 *         description: Файл экспорта
 */
router.get('/export', ctrl.exportUsers);

/**
 * @openapi
 * /api/users/import:
 *   post:
 *     summary: Импорт пользователей
 *     tags: [Users]
 *     responses:
 *       201:
 *         description: Результат импорта
 */
router.post('/import', authMiddleware(true), requireRole('admin'), ctrl.importUsers);

/**
 * @openapi
 * /api/users/{id}:
 *   get:
 *     summary: Получить пользователя по ID
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Пользователь }
 *       404: { description: Не найден }
 */
router.get('/:id', ctrl.getUser);

/**
 * @openapi
 * /api/users:
 *   post:
 *     summary: Создать пользователя
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UserInput'
 *     responses:
 *       201: { description: Создан }
 *       400: { description: Ошибка валидации }
 *       409: { description: Email уже существует }
 */
router.post('/', authMiddleware(true), validate(createUserSchema), ctrl.createUser);

/**
 * @openapi
 * /api/users/{id}:
 *   put:
 *     summary: Обновить пользователя
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Обновлён }
 */
router.put('/:id', authMiddleware(true), requireSelfOrAdmin('id'), validate(updateUserSchema), ctrl.updateUser);

/**
 * @openapi
 * /api/users/{id}:
 *   delete:
 *     summary: Удалить пользователя (soft delete)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Удалён }
 */
router.delete('/:id', authMiddleware(true), requireSelfOrAdmin('id'), ctrl.deleteUser);

/**
 * @openapi
 * /api/users/{id}/avatar:
 *   post:
 *     summary: Загрузить аватар
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Загружено }
 */
router.post('/:id/avatar', authMiddleware(true), requireSelfOrAdmin('id'), upload.single('avatar'), ctrl.uploadAvatar);

module.exports = router;
