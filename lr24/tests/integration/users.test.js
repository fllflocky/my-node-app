'use strict';

const { setup, teardown, agent, registerAndLogin } = require('../helpers');

beforeAll(async () => {
  await setup();
});

afterAll(async () => {
  await teardown();
});

describe('Users API integration', () => {
  test('GET /health returns ok', async () => {
    const res = await agent().get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.db).toBe('connected');
    expect(res.headers['x-group']).toBe('BBMO-01-23');
    expect(res.headers['x-group-name']).toBe(encodeURIComponent('ББМО-01-23'));
  });

  test('POST /api/users requires auth', async () => {
    const res = await agent().post('/api/users').send({
      name: 'Петр', email: 'petr@example.com', group_name: 'ББМО-01-23', age: 20,
    });
    expect(res.status).toBe(401);
  });

  test('register, create, list, get, update, delete user', async () => {
    const admin = await registerAndLogin({ email: `admin_${Date.now()}@example.com`, role: 'admin', name: 'Admin' });
    expect(admin.reg.status).toBe(201);
    expect(admin.token).toBeTruthy();

    const createRes = await agent()
      .post('/api/users')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Иван Иванов', email: `ivan_${Date.now()}@example.com`, group_name: 'ББМО-01-23', age: 20, course: 2 });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.name).toBe('Иван Иванов');
    const id = createRes.body.data._id;

    const listRes = await agent().get('/api/users?page=1&limit=10&sort=-created_at');
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.data)).toBe(true);
    expect(listRes.body.pagination).toBeDefined();

    const getRes = await agent().get(`/api/users/${id}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.email).toContain('ivan_');

    const putRes = await agent()
      .put(`/api/users/${id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ age: 21 });
    expect(putRes.status).toBe(200);
    expect(putRes.body.data.age).toBe(21);

    const delRes = await agent()
      .delete(`/api/users/${id}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(delRes.status).toBe(200);

    const getAfter = await agent().get(`/api/users/${id}`);
    expect(getAfter.status).toBe(404);
  });

  test('validation error returns 400 with details', async () => {
    const admin = await registerAndLogin({ email: `admin2_${Date.now()}@example.com`, role: 'admin', name: 'Admin2' });
    const res = await agent()
      .post('/api/users')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'П', email: 'invalid', group_name: 'bad', age: 10 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
    expect(Array.isArray(res.body.details)).toBe(true);
  });

  test('duplicate email returns 409', async () => {
    const admin = await registerAndLogin({ email: `admin3_${Date.now()}@example.com`, role: 'admin', name: 'Admin3' });
    const email = `dup_${Date.now()}@example.com`;
    const payload = { name: 'Петр Петров', email, group_name: 'ББМО-01-23', age: 22, course: 2 };
    const first = await agent().post('/api/users').set('Authorization', `Bearer ${admin.token}`).send(payload);
    expect(first.status).toBe(201);
    const second = await agent().post('/api/users').set('Authorization', `Bearer ${admin.token}`).send(payload);
    expect(second.status).toBe(409);
  });

  test('search, stats, export endpoints work', async () => {
    const resSearch = await agent().get('/api/users/search?q=Admin');
    expect(resSearch.status).toBe(200);
    expect(typeof resSearch.body.found).toBe('number');

    const resStats = await agent().get('/api/users/stats');
    expect(resStats.status).toBe(200);
    expect(resStats.body.data).toHaveProperty('total');
    expect(resStats.body.data).toHaveProperty('byGroup');

    const resExport = await agent().get('/api/users/export?format=json');
    expect(resExport.status).toBe(200);
    expect(Array.isArray(resExport.body.data)).toBe(true);
  });
});


