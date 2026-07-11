const request = require('supertest');
const app = require('../src/app');
const { resetDB, createUser } = require('./helpers');

beforeEach(resetDB);

const ORIGINAL_KEY = process.env.GROQ_API_KEY;

afterEach(() => {
  // Prevent env leakage between test files running in the same process
  // (the suite runs with --runInBand).
  if (ORIGINAL_KEY === undefined) delete process.env.GROQ_API_KEY;
  else process.env.GROQ_API_KEY = ORIGINAL_KEY;
  if (global.fetch && global.fetch.mockRestore) global.fetch.mockRestore();
});

describe('AI assistant status', () => {
  test('reports not configured when GROQ_API_KEY is unset', async () => {
    delete process.env.GROQ_API_KEY;
    const { token } = await createUser();

    const res = await request(app).get('/api/assistant/status').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.configured).toBe(false);
  });

  test('reports configured when GROQ_API_KEY is set', async () => {
    process.env.GROQ_API_KEY = 'test-key';
    const { token } = await createUser();

    const res = await request(app).get('/api/assistant/status').set('Authorization', `Bearer ${token}`);
    expect(res.body.data.configured).toBe(true);
  });
});

describe('AI assistant parsing', () => {
  test('returns 503 when the assistant is not configured', async () => {
    delete process.env.GROQ_API_KEY;
    const { token } = await createUser();

    const res = await request(app)
      .post('/api/assistant/parse')
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'table for 4 tomorrow night' });

    expect(res.status).toBe(503);
  });

  test('rejects an empty message', async () => {
    process.env.GROQ_API_KEY = 'test-key';
    const { token } = await createUser();

    const res = await request(app)
      .post('/api/assistant/parse')
      .set('Authorization', `Bearer ${token}`)
      .send({ message: '' });

    expect(res.status).toBe(400);
  });

  test('parses a message into date/timeSlot/guests using the (mocked) Groq API', async () => {
    process.env.GROQ_API_KEY = 'test-key';
    const { token } = await createUser();

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                date: '2026-08-01',
                timeSlot: '19:30-21:00',
                guests: 4,
                reply: 'Got it — table for 4 on Aug 1st, evening.',
              }),
            },
          },
        ],
      }),
    });

    const res = await request(app)
      .post('/api/assistant/parse')
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'table for 4 tomorrow night' });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      date: '2026-08-01',
      timeSlot: '19:30-21:00',
      guests: 4,
      reply: 'Got it — table for 4 on Aug 1st, evening.',
    });
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch.mock.calls[0][0]).toContain('groq.com');
  });

  test('falls back gracefully with a 502 when the AI API call fails', async () => {
    process.env.GROQ_API_KEY = 'test-key';
    const { token } = await createUser();

    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => 'internal error',
    });

    const res = await request(app)
      .post('/api/assistant/parse')
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'table for 2 friday' });

    expect(res.status).toBe(502);
  });

  test('admins cannot use the customer-only assistant endpoint', async () => {
    process.env.GROQ_API_KEY = 'test-key';
    const { token } = await createUser({ role: 'admin' });

    const res = await request(app)
      .post('/api/assistant/parse')
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'table for 2' });

    expect(res.status).toBe(403);
  });
});
