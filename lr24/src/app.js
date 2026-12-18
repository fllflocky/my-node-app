'use strict';

const Koa = require('koa');
const bodyParser = require('koa-bodyparser');
const cors = require('@koa/cors');
const helmet = require('koa-helmet');
const { koaSwagger } = require('koa2-swagger-ui');

const config = require('./config/env');
const dbMiddleware = require('./middleware/db');
const errorMiddleware = require('./middleware/error');
const loggerMiddleware = require('./middleware/logger');
const rateLimit = require('./middleware/rateLimit');
const groupHeader = require('./middleware/groupHeader');
const { metricsMiddleware } = require('./utils/metrics');
const router = require('./routes');
const swaggerSpec = require('./docs/swagger');

function createApp() {
  const app = new Koa();
  app.proxy = true;

  app.use(errorMiddleware());
  app.use(metricsMiddleware());
  app.use(loggerMiddleware());
  app.use(groupHeader());
  // CSP must allow the Swagger UI CDN scripts and its inline initializer,
  // otherwise /api-docs renders as a blank page.
  app.use(helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdnjs.cloudflare.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://cdnjs.cloudflare.com', 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:'],
      },
    },
  }));
  app.use(cors({
    origin: (ctx) => {
      const origin = ctx.get('Origin');
      const allowed = config.corsOrigin.split(',').map((s) => s.trim());
      if (!origin || allowed.includes('*') || allowed.includes(origin)) return origin || '*';
      return allowed[0];
    },
    credentials: true,
  }));
  app.use(rateLimit());
  app.use(bodyParser({
    enableTypes: ['json', 'form', 'text'],
    jsonLimit: '1mb',
    onerror: (err, ctx) => {
      ctx.throw(400, 'Invalid JSON body');
    },
  }));
  app.use(dbMiddleware());

  // Swagger
  app.use(koaSwagger({
    routePrefix: '/api-docs',
    swaggerOptions: { spec: swaggerSpec },
  }));
  // raw spec
  const Router = require('@koa/router');
  const specRouter = new Router();
  specRouter.get('/api-docs.json', (ctx) => { ctx.body = swaggerSpec; });
  app.use(specRouter.routes()).use(specRouter.allowedMethods());

  app.use(router.routes());
  app.use(router.allowedMethods());

  app.on('error', (err, ctx) => {
    // already handled by errorMiddleware; keep for unexpected ones
    if (ctx && ctx.status >= 500) {
      // logged there
    }
  });

  return app;
}

module.exports = { createApp };

