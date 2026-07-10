// Seeds the database with an admin user, a sample customer, and a fixed
// set of restaurant tables. Run with: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Table = require('../models/Table');
const Reservation = require('../models/Reservation');

const run = async () => {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Table.deleteMany({}),
    Reservation.deleteMany({}),
  ]);

  await User.create([
    { name: 'Admin User', email: 'admin@restaurant.com', password: 'admin123', role: 'admin' },
    { name: 'Jane Customer', email: 'jane@example.com', password: 'password123', role: 'customer' },
  ]);

  await Table.create([
    { tableNumber: 1, capacity: 2 },
    { tableNumber: 2, capacity: 2 },
    { tableNumber: 3, capacity: 4 },
    { tableNumber: 4, capacity: 4 },
    { tableNumber: 5, capacity: 6 },
    { tableNumber: 6, capacity: 8 },
  ]);

  console.log('Seed complete:');
  console.log('  Admin login:    admin@restaurant.com / admin123');
  console.log('  Customer login: jane@example.com / password123');

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
