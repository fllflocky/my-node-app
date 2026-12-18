'use strict';

const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');

const register = asyncHandler(async (ctx) => {
  const result = await authService.register(ctx.db, ctx.request.body);
  ctx.status = 201;
  ctx.body = { data: { userId: result.user._id, email: result.user.email }, accessToken: result.accessToken, refreshToken: result.refreshToken };
});

const login = asyncHandler(async (ctx) => {
  const result = await authService.login(ctx.db, ctx.request.body);
  ctx.body = { accessToken: result.accessToken, refreshToken: result.refreshToken, expiresIn: result.expiresIn, user: result.user };
});

const refresh = asyncHandler(async (ctx) => {
  const { refreshToken } = ctx.request.body;
  const result = await authService.refresh(ctx.db, refreshToken);
  ctx.body = result;
});

const logout = asyncHandler(async (ctx) => {
  const { refreshToken } = ctx.request.body || {};
  const userId = ctx.state.user?.userId;
  const result = await authService.logout(ctx.db, refreshToken, userId);
  ctx.body = { data: result };
});

const me = asyncHandler(async (ctx) => {
  ctx.body = { data: ctx.state.user };
});

module.exports = { register, login, refresh, logout, me };
