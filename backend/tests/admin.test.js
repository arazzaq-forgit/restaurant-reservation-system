const request = require('supertest');
const app = require('../src/app');
const { resetDB, createUser, createTable } = require('./helpers');
const { TIME_SLOTS } = require('../src/utils/constants');

beforeEach(resetDB);

const FUTURE_DATE = (() => {
  const d = new Date();
  d.setDate(d.getDate() + 10);
  return d.toISOString().slice(0, 10);
})();

describe('Admin reservation management', () => {
  test('a customer is forbidden from all /api/admin routes', async () => {
    const { token } = await createUser();
    const res = await request(app).get('/api/admin/reservations').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  test('an admin sees reservations from every customer, filterable by date', async () => {
    const { token: adminToken } = await createUser({ role: 'admin' });
    const { token: custToken } = await createUser();
    const table = await createTable({ tableNumber: 100, capacity: 4 });

    await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${custToken}`)
      .send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 2, tableId: table._id });

    const all = await request(app).get('/api/admin/reservations').set('Authorization', `Bearer ${adminToken}`);
    expect(all.body.data).toHaveLength(1);

    const filtered = await request(app)
      .get('/api/admin/reservations')
      .set('Authorization', `Bearer ${adminToken}`)
      .query({ date: '1999-01-01' });
    expect(filtered.body.data).toHaveLength(0);
  });

  test('an admin can cancel any reservation, freeing the slot', async () => {
    const { token: adminToken } = await createUser({ role: 'admin' });
    const { token: custToken } = await createUser();
    const table = await createTable({ tableNumber: 101, capacity: 4 });

    const created = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${custToken}`)
      .send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 2, tableId: table._id });

    const cancel = await request(app)
      .delete(`/api/admin/reservations/${created.body.data._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(cancel.status).toBe(200);
    expect(cancel.body.data.status).toBe('cancelled');

    // slot should be bookable again
    const rebook = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${custToken}`)
      .send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 2, tableId: table._id });
    expect(rebook.status).toBe(201);
  });

  test('an admin update that would conflict with another confirmed reservation is rejected', async () => {
    const { token: adminToken } = await createUser({ role: 'admin' });
    const { token: custToken } = await createUser();
    const table = await createTable({ tableNumber: 102, capacity: 4 });

    const first = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${custToken}`)
      .send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 2, tableId: table._id });

    const second = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${custToken}`)
      .send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[1], guests: 2, tableId: table._id });

    // try to move the second reservation into the first one's slot
    const res = await request(app)
      .put(`/api/admin/reservations/${second.body.data._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ timeSlot: TIME_SLOTS[0] });

    expect(res.status).toBe(409);
  });

  test('analytics returns a continuous daily series and time-slot totals', async () => {
    const { token: adminToken } = await createUser({ role: 'admin' });
    const { token: custToken } = await createUser();
    const table = await createTable({ tableNumber: 103, capacity: 4 });

    await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${custToken}`)
      .send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 3, tableId: table._id });

    const res = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`)
      .query({ days: 30 });

    expect(res.status).toBe(200);
    expect(res.body.data.byDay.length).toBe(30);
    expect(res.body.data.totals.confirmed).toBeGreaterThanOrEqual(1);
  });

  test('customers cannot access analytics', async () => {
    const { token } = await createUser();
    const res = await request(app).get('/api/admin/analytics').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });
});
