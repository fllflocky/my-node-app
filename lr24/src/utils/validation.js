'use strict';

const Joi = require('joi');

const groupPattern = /^ББМО-\d{2}-\d{2}$/;

const createUserSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  group_name: Joi.string().pattern(groupPattern).required(),
  age: Joi.number().integer().min(16).max(100).required(),
  course: Joi.number().integer().min(1).max(4).optional(),
  password: Joi.string().min(6).max(100).optional(),
  role: Joi.string().valid('user', 'admin', 'moderator').optional(),
});

const updateUserSchema = Joi.object({
  name: Joi.string().min(2).max(100),
  email: Joi.string().email(),
  group_name: Joi.string().pattern(groupPattern),
  age: Joi.number().integer().min(16).max(100),
  course: Joi.number().integer().min(1).max(4),
  password: Joi.string().min(6).max(100),
  role: Joi.string().valid('user', 'admin', 'moderator'),
}).min(1);

const listUsersQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  sort: Joi.string().valid('name', '-name', 'email', '-email', 'age', '-age', 'course', '-course', 'group_name', '-group_name', 'created_at', '-created_at').default('-created_at'),
  group_name: Joi.string().pattern(groupPattern),
  course: Joi.number().integer().min(1).max(4),
  age_min: Joi.number().integer().min(16).max(100),
  age_max: Joi.number().integer().min(16).max(100),
  search: Joi.string().min(1).max(100),
});

const searchQuerySchema = Joi.object({
  q: Joi.string().min(1).max(100).required(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).max(100).required(),
  group_name: Joi.string().pattern(groupPattern).required(),
  age: Joi.number().integer().min(16).max(100).required(),
  course: Joi.number().integer().min(1).max(4).optional(),
  role: Joi.string().valid('user', 'admin', 'moderator').optional(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const refreshSchema = Joi.object({
  refreshToken: Joi.string().required(),
});

module.exports = {
  createUserSchema,
  updateUserSchema,
  listUsersQuerySchema,
  searchQuerySchema,
  registerSchema,
  loginSchema,
  refreshSchema,
};
