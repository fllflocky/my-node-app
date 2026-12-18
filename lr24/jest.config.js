'use strict';

module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testTimeout: 30000,
  verbose: true,
  collectCoverageFrom: ['src/**/*.js', '!src/server.js'],
};
