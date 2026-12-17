'use strict';

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const config = {
  uri: process.env.MONGODB_URI || 'mongodb://student:password@localhost:27017/bbmo_01_23',
  dbName: process.env.DB_NAME || 'bbmo_01_23',
  group: process.env.GROUP_CODE || 'ББМО-01-23',
  port: Number(process.env.PORT || 3000),
  wsPort: Number(process.env.WS_PORT || 3001),
};

module.exports = config;
