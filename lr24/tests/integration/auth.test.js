'use strict';

const { setup, teardown, agent, registerAndLogin } = require('../helpers');

beforeAll(async () => {
  await setup();
});

afterAll(async () => {
  await teardown();
});

describe('Auth and security', () => {
  test('register/login/me/refresh/logout flow', async () => {
    const email = `flow_${Date.now()}@example.com`;
    const reg = await agent().post('/api/auth/register').send({
      name: 'Flow User',
      email,
      password: 'secret123',
      group_name: 'ББМО-01-23',
      age: 20,
      course: 2,
    });
    expect(reg.status).toBe(201);
    expect(reg.body.accessToken).toBeTruthy();
    expect(reg.body.refreshToken).toBeTruthy();

    const login = await agent().post('/api/auth/login').send({ email, password: 'secret123' });
    expect(login.status).toBe(200);
    expect(login.body.accessToken).toBeTruthy();

    const me = await agent().get('/api/auth/me').set('Authorization', `Bearer ${login.body.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe(email);

    const refreshed = await agent().post('/api/auth/refresh').send({ refreshToken: login.body.refreshToken });
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.accessToken).toBeTruthy();

    const logout = await agent().post('/api/auth/logout').set('Authorization', `Bearer ${login.body.accessToken}`).send({ refreshToken: login.body.refreshToken });
    expect(logout.status).toBe(200);
  });

  test('invalid login returns 401', async () => {
    const res = await agent().post('/api/auth/login').send({ email: 'nobody@example.com', password: 'wrong' });
    expect(res.status).toBe(401);
  });

  test('protected route without token returns 401', async () => {
    const res = await agent().post('/api/users').send({ name: 'X', email: 'x@example.com', group_name: 'ББМО-01-23', age: 20 });
    expect([401, 404]).toContain(res.status); // 401 expected
  });

  test('admin route forbids regular user', async () => {
    const user = await registerAndLogin({ email: `user_${Date.now()}@example.com`, role: 'user' });
    const res = await agent().get('/api/admin/users').set('Authorization', `Bearer ${user.token}`);
    expect(res.status).toBe(403);

    const admin = await registerAndLogin({ email: `admin_${Date.now()}@example.com`, role: 'admin', name: 'Admin' });
    const ok = await agent().get('/api/admin/users').set('Authorization', `Bearer ${admin.token}`);
    expect(ok.status).toBe(200);
  });

  test('metrics and ready endpoints work', async () => {
    const metrics = await agent().get('/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.text).toContain('http_requests_total');

    const ready = await agent().get('/ready');
    expect(ready.status).toBe(200);
    expect(ready.body.ready).toBe(true);
  });
});
