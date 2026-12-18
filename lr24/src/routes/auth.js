'use strict';

const Router = require('@koa/router');
const ctrl = require('../controllers/authController');
const validate = require('../middleware/validate');
const { authMiddleware } = require('../middleware/auth');
const { registerSchema, loginSchema, refreshSchema } = require('../utils/validation');

const router = new Router({ prefix: '/api/auth' });

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     summary: Регистрация пользователя
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterInput'
 *     responses:
 *       201: { description: Зарегистрирован }
 *       409: { description: Email уже существует }
 */
router.post('/register', validate(registerSchema), ctrl.register);

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     summary: Вход (получение JWT)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginInput'
 *     responses:
 *       200: { description: Успешный вход }
 *       401: { description: Неверные учётные данные }
 */
router.post('/login', validate(loginSchema), ctrl.login);

/**
 * @openapi
 * /api/auth/refresh:
 *   post:
 *     summary: Обновление access token
 *     tags: [Auth]
 *     responses:
 *       200: { description: Новый токен }
 *       401: { description: Неверный refresh token }
 */
router.post('/refresh', validate(refreshSchema), ctrl.refresh);

/**
 * @openapi
 * /api/auth/logout:
 *   post:
 *     summary: Выход
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Выход выполнен }
 */
router.post('/logout', authMiddleware(false), ctrl.logout);

/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     summary: Текущий пользователь (по JWT)
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Payload токена }
 */
router.get('/me', authMiddleware(true), ctrl.me);

module.exports = router;
