const request = require('supertest');
const app = require('../src/app');
const { resetDB, createUser, createTable } = require('./helpers');
const { TIME_SLOTS } = require('../src/utils/constants');

beforeEach(resetDB);

const FUTURE_DATE = (() => {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString().slice(0, 10);
})();

describe('Reservation availability & conflict handling', () => {
  test('a table not yet booked shows up as available', async () => {
    const { token } = await createUser();
    const table = await createTable({ tableNumber: 1, capacity: 4 });

    const res = await request(app)
      .get('/api/reservations/availability')
      .set('Authorization', `Bearer ${token}`)
      .query({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 2 });

    expect(res.status).toBe(200);
    expect(res.body.data.map((t) => t._id)).toContain(String(table._id));
  });

  test('excludes tables below the requested party size', async () => {
    const { token } = await createUser();
    await createTable({ tableNumber: 2, capacity: 2 });

    const res = await request(app)
      .get('/api/reservations/availability')
      .set('Authorization', `Bearer ${token}`)
      .query({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 6 });

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
  });

  test('creates a reservation and auto-assigns the smallest suitable table', async () => {
    const { token } = await createUser();
    await createTable({ tableNumber: 10, capacity: 8 });
    const small = await createTable({ tableNumber: 11, capacity: 2 });

    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 2 });

    expect(res.status).toBe(201);
    expect(res.body.data.table._id).toBe(String(small._id));
  });

  test('rejects booking a table below its capacity', async () => {
    const { token } = await createUser();
    const table = await createTable({ tableNumber: 20, capacity: 2 });

    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 5, tableId: table._id });

    expect(res.status).toBe(400);
  });

  test('prevents double-booking the same table, date and time slot', async () => {
    const { token: token1 } = await createUser();
    const { token: token2 } = await createUser();
    const table = await createTable({ tableNumber: 30, capacity: 4 });

    const first = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token1}`)
      .send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 2, tableId: table._id });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token2}`)
      .send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 2, tableId: table._id });
    expect(second.status).toBe(409);
  });

  test('allows the same table to be booked again after the first booking is cancelled', async () => {
    const { token } = await createUser();
    const table = await createTable({ tableNumber: 40, capacity: 4 });

    const first = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 2, tableId: table._id });

    await request(app)
      .delete(`/api/reservations/${first.body.data._id}`)
      .set('Authorization', `Bearer ${token}`);

    const second = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 2, tableId: table._id });

    expect(second.status).toBe(201);
  });

  test('a different table can still be booked for the same date/time slot', async () => {
    const { token } = await createUser();
    const tableA = await createTable({ tableNumber: 50, capacity: 4 });
    const tableB = await createTable({ tableNumber: 51, capacity: 4 });

    const first = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 2, tableId: tableA._id });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 2, tableId: tableB._id });
    expect(second.status).toBe(201);
  });

  test('rejects a reservation date in the past', async () => {
    const { token } = await createUser();
    await createTable({ tableNumber: 60, capacity: 4 });

    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2000-01-01', timeSlot: TIME_SLOTS[0], guests: 2 });

    expect(res.status).toBe(400);
  });

  test('rejects an invalid time slot', async () => {
    const { token } = await createUser();
    await createTable({ tableNumber: 61, capacity: 4 });

    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: FUTURE_DATE, timeSlot: '03:00-04:00', guests: 2 });

    expect(res.status).toBe(400);
  });

  test('a customer can only see and cancel their own reservations', async () => {
    const { token: token1 } = await createUser();
    const { token: token2 } = await createUser();
    const table = await createTable({ tableNumber: 70, capacity: 4 });

    const created = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token1}`)
      .send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 2, tableId: table._id });

    const myList = await request(app).get('/api/reservations/my').set('Authorization', `Bearer ${token2}`);
    expect(myList.body.data).toHaveLength(0);

    const cancelAttempt = await request(app)
      .delete(`/api/reservations/${created.body.data._id}`)
      .set('Authorization', `Bearer ${token2}`);
    expect(cancelAttempt.status).toBe(403);
  });
});

describe('Role-based access on reservation routes', () => {
  test('admins cannot create a reservation through the customer endpoint', async () => {
    const { token } = await createUser({ role: 'admin' });
    await createTable({ tableNumber: 80, capacity: 4 });

    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 2 });

    expect(res.status).toBe(403);
  });

  test('unauthenticated requests are rejected', async () => {
    const res = await request(app).post('/api/reservations').send({ date: FUTURE_DATE, timeSlot: TIME_SLOTS[0], guests: 2 });
    expect(res.status).toBe(401);
  });
});
