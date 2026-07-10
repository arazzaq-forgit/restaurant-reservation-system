const request = require('supertest');
const app = require('../src/app');
const { resetDB, createUser, createTable } = require('./helpers');

beforeEach(resetDB);

describe('Table management (role-based access)', () => {
  test('a customer can list tables but cannot create one', async () => {
    const { token } = await createUser();
    await createTable({ tableNumber: 1 });

    const list = await request(app).get('/api/tables').set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);

    const create = await request(app)
      .post('/api/tables')
      .set('Authorization', `Bearer ${token}`)
      .send({ tableNumber: 2, capacity: 4 });
    expect(create.status).toBe(403);
  });

  test('an admin can create, update and delete a table', async () => {
    const { token } = await createUser({ role: 'admin' });

    const create = await request(app)
      .post('/api/tables')
      .set('Authorization', `Bearer ${token}`)
      .send({ tableNumber: 99, capacity: 6 });
    expect(create.status).toBe(201);
    const id = create.body.data._id;

    const update = await request(app)
      .put(`/api/tables/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ isActive: false });
    expect(update.status).toBe(200);
    expect(update.body.data.isActive).toBe(false);

    const del = await request(app).delete(`/api/tables/${id}`).set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(200);
  });

  test('rejects a table with invalid input', async () => {
    const { token } = await createUser({ role: 'admin' });
    const res = await request(app)
      .post('/api/tables')
      .set('Authorization', `Bearer ${token}`)
      .send({ tableNumber: -1, capacity: 0 });
    expect(res.status).toBe(400);
  });

  test('inactive tables are excluded from availability by default', async () => {
    const { token } = await createUser({ role: 'admin' });
    await createTable({ tableNumber: 5, capacity: 4, isActive: false });

    const list = await request(app).get('/api/tables').set('Authorization', `Bearer ${token}`);
    expect(list.body.data).toHaveLength(0);

    const listAll = await request(app)
      .get('/api/tables')
      .set('Authorization', `Bearer ${token}`)
      .query({ includeInactive: 'true' });
    expect(listAll.body.data).toHaveLength(1);
  });
});
