'use strict';

const { createUserSchema, listUsersQuerySchema, loginSchema } = require('../../src/utils/validation');

describe('validation schemas', () => {
  test('createUserSchema accepts valid payload', () => {
    const { error, value } = createUserSchema.validate({
      name: 'Иван Иванов',
      email: 'ivan@example.com',
      group_name: 'ББМО-01-23',
      age: 20,
      course: 2,
    });
    expect(error).toBeUndefined();
    expect(value.email).toBe('ivan@example.com');
  });

  test('createUserSchema rejects invalid payload', () => {
    const { error } = createUserSchema.validate({
      name: 'И',
      email: 'bad',
      group_name: 'bad',
      age: 10,
    }, { abortEarly: false });
    expect(error).toBeTruthy();
    expect(error.details.length).toBeGreaterThanOrEqual(3);
  });

  test('listUsersQuerySchema applies defaults and validates sort', () => {
    const { error, value } = listUsersQuerySchema.validate({});
    expect(error).toBeUndefined();
    expect(value.page).toBe(1);
    expect(value.limit).toBe(10);
    expect(value.sort).toBe('-created_at');
  });

  test('listUsersQuerySchema rejects bad page', () => {
    const { error } = listUsersQuerySchema.validate({ page: 0 });
    expect(error).toBeTruthy();
  });

  test('loginSchema requires email and password', () => {
    const { error } = loginSchema.validate({ email: 'a@b.com' });
    expect(error).toBeTruthy();
  });
});
