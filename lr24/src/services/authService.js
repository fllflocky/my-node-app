'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { User } = require('../models/userModel');
const { UnauthorizedError, ConflictError } = require('../utils/errors');

function log(action, details) {
  const ts = new Date().toISOString().replace('T', ' ').slice(0, 19);
  console.log(`[${ts}] [AUTH] ${action}${details ? ': ' + details : ''}`);
}

function signAccessToken(user) {
  return jwt.sign({ userId: String(user._id), email: user.email, role: user.role || 'user' }, config.jwtAccessSecret, {
    expiresIn: config.jwtAccessTtl,
    algorithm: 'HS256',
  });
}

function signRefreshToken(user) {
  return jwt.sign({ userId: String(user._id), type: 'refresh' }, config.jwtRefreshSecret, {
    expiresIn: config.jwtRefreshTtl,
    algorithm: 'HS256',
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, config.jwtAccessSecret, { algorithms: ['HS256'] });
}

function verifyRefreshToken(token) {
  return jwt.verify(token, config.jwtRefreshSecret, { algorithms: ['HS256'] });
}

async function register(db, data) {
  log('Регистрация', data.email);
  const existing = await User.findByEmail(db, data.email);
  if (existing) {
    log('Email уже существует', data.email);
    throw new ConflictError('Email already exists');
  }
  const user = await User.create(db, { ...data, role: data.role || 'user' });
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  await User.addRefreshToken(db, user._id, refreshToken);
  log('Регистрация успешна', data.email);
  return { user, accessToken, refreshToken };
}

async function login(db, { email, password }) {
  log('Попытка входа', email);
  const user = await User.findByEmail(db, email, { includePassword: true });
  if (!user || !user.password_hash) {
    log('Неудачный вход (пользователь не найден)', email);
    throw new UnauthorizedError('Invalid credentials');
  }
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    log('Неудачный вход (неверный пароль)', email);
    throw new UnauthorizedError('Invalid credentials');
  }
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  await User.addRefreshToken(db, user._id, refreshToken);
  log('Вход успешен', email);
  const { password_hash, refresh_tokens, ...safe } = user;
  return { user: safe, accessToken, refreshToken, expiresIn: 900 };
}

async function refresh(db, refreshToken) {
  if (!refreshToken) throw new UnauthorizedError('Refresh token required');
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (err) {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }
  const stored = await User.hasRefreshToken(db, payload.userId, refreshToken);
  if (!stored) throw new UnauthorizedError('Refresh token revoked');
  const user = await User.findById(db, payload.userId);
  if (!user) throw new UnauthorizedError('User not found');
  const accessToken = signAccessToken(user);
  const newRefresh = signRefreshToken(user);
  await User.removeRefreshToken(db, user._id, refreshToken);
  await User.addRefreshToken(db, user._id, newRefresh);
  log('Токен обновлён', user.email);
  return { accessToken, refreshToken: newRefresh, expiresIn: 900 };
}

async function logout(db, refreshToken, userId) {
  if (refreshToken && userId) {
    await User.removeRefreshToken(db, userId, refreshToken);
  }
  log('Выход', userId || 'unknown');
  return { success: true };
}

module.exports = {
  register,
  login,
  refresh,
  logout,
  verifyAccessToken,
  signAccessToken,
};
