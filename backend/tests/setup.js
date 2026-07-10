// Global Jest setup: spins up an in-memory MongoDB instance for the whole
// test run so the suite never touches a real database, then tears it down
// after all tests finish. Each test file clears collections between tests
// (see helpers.js) to keep tests isolated from one another.
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  if (mongod) await mongod.stop();
});
