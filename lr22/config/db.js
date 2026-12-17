'use strict';

const mysql = require('mysql2/promise');
const config = require('./env');

function baseConfig(overrides = {}) {
  return {
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    charset: 'utf8mb4',
    decimalNumbers: true,
    allowPublicKeyRetrieval: true,
    ...overrides,
  };
}

function createPool(overrides = {}) {
  return mysql.createPool({
    ...baseConfig(overrides),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });
}

function createConnection(overrides = {}) {
  return mysql.createConnection(baseConfig(overrides));
}

module.exports = { baseConfig, createPool, createConnection };
