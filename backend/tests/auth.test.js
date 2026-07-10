const request = require('supertest');
const app = require('../src/app');
const { resetDB, createUser } = require('./helpers');

beforeEach(resetDB);

describe('Auth', () => {
  test('registers a new user as customer, ignoring a requested admin role', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
      role: 'admin',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('customer');
    expect(res.body.data.token).toBeDefined();
  });

  test('rejects registration with a duplicate email', async () => {
    await createUser({ email: 'dupe@example.com' });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Someone Else',
      email: 'dupe@example.com',
      password: 'password123',
    });

    expect(res.status).toBe(409);
  });

  test('rejects registration with missing fields', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'x@example.com' });
    expect(res.status).toBe(400);
  });

  test('logs in with correct credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'password123',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'password123',
    });

    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeDefined();
  });

  test('rejects login with wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Carl',
      email: 'carl@example.com',
      password: 'password123',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'carl@example.com',
      password: 'wrongpassword',
    });

    expect(res.status).toBe(401);
  });

  test('rejects /me without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('returns the current user profile with a valid token', async () => {
    const { token, user } = await createUser({ email: 'me@example.com' });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe(user.email);
  });
});
