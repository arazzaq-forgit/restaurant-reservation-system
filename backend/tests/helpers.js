const User = require('../src/models/User');
const Table = require('../src/models/Table');
const Reservation = require('../src/models/Reservation');
const generateToken = require('../src/utils/generateToken');

// Clears all collections. Call in beforeEach so every test starts from a
// known-empty state regardless of test execution order.
const resetDB = async () => {
  await Promise.all([
    User.deleteMany({}),
    Table.deleteMany({}),
    Reservation.deleteMany({}),
  ]);
};

const createUser = async (overrides = {}) => {
  const user = await User.create({
    name: 'Test User',
    email: `user${Date.now()}${Math.random()}@example.com`,
    password: 'password123',
    role: 'customer',
    ...overrides,
  });
  const token = generateToken(user._id, user.role);
  return { user, token };
};

const createAdmin = (overrides = {}) => createUser({ role: 'admin', name: 'Admin', ...overrides });

const createTable = (overrides = {}) =>
  Table.create({ tableNumber: Math.floor(Math.random() * 100000), capacity: 4, ...overrides });

module.exports = { resetDB, createUser, createAdmin, createTable };
