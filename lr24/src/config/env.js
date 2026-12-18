'use strict';

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

const config = {
  uri: process.env.MONGODB_URI || 'mongodb://student:password@localhost:27017/bbmo_01_23',
  dbName: process.env.DB_NAME || 'bbmo_01_23',
  group: process.env.GROUP_CODE || 'ББМО-01-23',
  port: Number(process.env.PORT || 3000),
  wsPort: Number(process.env.WS_PORT || 3001),
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'lr24_access_secret',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'lr24_refresh_secret',
  jwtAccessTtl: process.env.JWT_ACCESS_TTL || '15m',
  jwtRefreshTtl: process.env.JWT_REFRESH_TTL || '7d',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX || 100),
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60000),
  nodeEnv: process.env.NODE_ENV || 'development',
};

module.exports = config;
