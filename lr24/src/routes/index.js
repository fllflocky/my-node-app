'use strict';

const Router = require('@koa/router');
const usersRouter = require('./users');
const authRouter = require('./auth');
const adminRouter = require('./admin');
const healthController = require('../controllers/healthController');
const { metricsHandler } = require('../utils/metrics');

const router = new Router();

router.get('/health', healthController.health);
router.get('/ready', healthController.ready);
router.get('/metrics', metricsHandler);

router.use(usersRouter.routes(), usersRouter.allowedMethods());
router.use(authRouter.routes(), authRouter.allowedMethods());
router.use(adminRouter.routes(), adminRouter.allowedMethods());

module.exports = router;
