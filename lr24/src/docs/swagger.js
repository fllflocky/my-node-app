'use strict';

const path = require('path');
const swaggerJSDoc = require('swagger-jsdoc');
const config = require('../config/env');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'LR24 Users REST API',
      version: '1.0.0',
      description: `REST API для работы с пользователями (MongoDB + Koa.js). Группа: ${config.group}.`,
    },
    servers: [{ url: `http://localhost:${config.port}`, description: 'Local' }],
    tags: [
      { name: 'Users', description: 'Пользователи' },
      { name: 'Auth', description: 'Аутентификация' },
      { name: 'Admin', description: 'Администрирование' },
      { name: 'System', description: 'Мониторинг' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
        UserInput: {
          type: 'object',
          required: ['name', 'email', 'group_name', 'age'],
          properties: {
            name: { type: 'string', example: 'Иван Иванов' },
            email: { type: 'string', example: 'ivan@example.com' },
            group_name: { type: 'string', example: 'ББМО-01-23' },
            age: { type: 'integer', example: 20 },
            course: { type: 'integer', example: 2 },
            password: { type: 'string', example: 'secret123' },
            role: { type: 'string', enum: ['user', 'admin', 'moderator'] },
          },
        },
        RegisterInput: {
          type: 'object',
          required: ['name', 'email', 'password', 'group_name', 'age'],
          properties: {
            name: { type: 'string', example: 'Иван Иванов' },
            email: { type: 'string', example: 'ivan@example.com' },
            password: { type: 'string', example: 'secret123' },
            group_name: { type: 'string', example: 'ББМО-01-23' },
            age: { type: 'integer', example: 20 },
            course: { type: 'integer', example: 2 },
          },
        },
        LoginInput: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', example: 'ivan@example.com' },
            password: { type: 'string', example: 'secret123' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            status: { type: 'integer' },
            details: { type: 'array', items: { type: 'object' } },
          },
        },
      },
    },
  },
  apis: [path.join(__dirname, '..', 'routes', '*.js')],
};

const swaggerSpec = swaggerJSDoc(options);
module.exports = swaggerSpec;
