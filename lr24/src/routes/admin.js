'use strict';

const Router = require('@koa/router');
const userService = require('../services/userService');
const asyncHandler = require('../utils/asyncHandler');
const { authMiddleware, requireRole } = require('../middleware/auth');

const router = new Router({ prefix: '/api/admin' });

/**
 * @openapi
 * /api/admin/users:
 *   get:
 *     summary: Список пользователей (только admin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Список }
 *       403: { description: Недостаточно прав }
 */
router.get('/users', authMiddleware(true), requireRole('admin'), asyncHandler(async (ctx) => {
  const result = await userService.listUsers(ctx.db, { page: 1, limit: 100, ...ctx.query });
  ctx.body = { data: result.data, pagination: result.pagination };
}));

module.exports = router;
