const Reservation = require('../models/Reservation');
const Table = require('../models/Table');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { TIME_SLOTS } = require('../utils/constants');

const isValidDateString = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d);

// Shared helper: given a date + timeSlot, return the set of table IDs
// that are already booked (confirmed) for that slot.
const getBookedTableIds = async (date, timeSlot) => {
  const bookings = await Reservation.find({ date, timeSlot, status: 'confirmed' }).select('table');
  return bookings.map((b) => b.table.toString());
};

// @desc    Check table availability for a given date/timeSlot/guests
// @route   GET /api/reservations/availability?date=YYYY-MM-DD&timeSlot=...&guests=2
// @access  Private
const checkAvailability = asyncHandler(async (req, res) => {
  const { date, timeSlot, guests } = req.query;

  if (!date || !isValidDateString(date)) {
    throw new ApiError(400, 'A valid date (YYYY-MM-DD) is required');
  }
  if (!timeSlot || !TIME_SLOTS.includes(timeSlot)) {
    throw new ApiError(400, `timeSlot must be one of: ${TIME_SLOTS.join(', ')}`);
  }

  const minGuests = guests ? Number(guests) : 1;

  const bookedIds = await getBookedTableIds(date, timeSlot);
  const availableTables = await Table.find({
    isActive: true,
    capacity: { $gte: minGuests },
    _id: { $nin: bookedIds },
  }).sort({ capacity: 1 });

  res.status(200).json({ success: true, data: availableTables });
});

// @desc    Create a reservation
// @route   POST /api/reservations
// @access  Private/Customer
const createReservation = asyncHandler(async (req, res) => {
  const { date, timeSlot, guests, tableId } = req.body;

  if (!date || !isValidDateString(date)) {
    throw new ApiError(400, 'A valid date (YYYY-MM-DD) is required');
  }
  if (!timeSlot || !TIME_SLOTS.includes(timeSlot)) {
    throw new ApiError(400, `timeSlot must be one of: ${TIME_SLOTS.join(', ')}`);
  }
  if (!guests || guests < 1) {
    throw new ApiError(400, 'guests must be a positive number');
  }

  // Reject bookings for dates in the past
  const today = new Date().toISOString().slice(0, 10);
  if (date < today) {
    throw new ApiError(400, 'Cannot create a reservation for a past date');
  }

  const bookedIds = await getBookedTableIds(date, timeSlot);

  let table;
  if (tableId) {
    table = await Table.findById(tableId);
    if (!table || !table.isActive) {
      throw new ApiError(404, 'Selected table not found or inactive');
    }
    if (table.capacity < guests) {
      throw new ApiError(400, `Table ${table.tableNumber} only seats ${table.capacity} guests`);
    }
    if (bookedIds.includes(table._id.toString())) {
      throw new ApiError(409, 'Selected table is already booked for this date and time slot');
    }
  } else {
    // Auto-assign the smallest suitable available table (best fit,
    // avoids wasting large tables on small parties).
    table = await Table.findOne({
      isActive: true,
      capacity: { $gte: guests },
      _id: { $nin: bookedIds },
    }).sort({ capacity: 1 });

    if (!table) {
      throw new ApiError(409, 'No tables available for the selected date, time slot and party size');
    }
  }

  // The unique partial index on {table, date, timeSlot, status:confirmed}
  // acts as a final safeguard against race conditions between the
  // availability check above and this insert.
  const reservation = await Reservation.create({
    user: req.user._id,
    table: table._id,
    date,
    timeSlot,
    guests,
  });

  const populated = await reservation.populate('table', 'tableNumber capacity');
  res.status(201).json({ success: true, data: populated });
});

// @desc    Get the logged-in customer's own reservations
// @route   GET /api/reservations/my
// @access  Private/Customer
const getMyReservations = asyncHandler(async (req, res) => {
  const reservations = await Reservation.find({ user: req.user._id })
    .populate('table', 'tableNumber capacity')
    .sort({ date: -1, timeSlot: 1 });

  res.status(200).json({ success: true, count: reservations.length, data: reservations });
});

// @desc    Cancel own reservation
// @route   DELETE /api/reservations/:id
// @access  Private/Customer (only their own) - admins use adminController for any reservation
const cancelMyReservation = asyncHandler(async (req, res) => {
  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) throw new ApiError(404, 'Reservation not found');

  if (reservation.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only cancel your own reservations');
  }
  if (reservation.status === 'cancelled') {
    throw new ApiError(400, 'Reservation is already cancelled');
  }

  reservation.status = 'cancelled';
  await reservation.save();

  res.status(200).json({ success: true, data: reservation });
});

module.exports = {
  checkAvailability,
  createReservation,
  getMyReservations,
  cancelMyReservation,
};
