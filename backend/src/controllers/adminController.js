const Reservation = require('../models/Reservation');
const Table = require('../models/Table');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { TIME_SLOTS } = require('../utils/constants');

// @desc    Get all reservations, optionally filtered by date and/or status
// @route   GET /api/admin/reservations?date=YYYY-MM-DD&status=confirmed
// @access  Private/Admin
const getAllReservations = asyncHandler(async (req, res) => {
  const { date, status } = req.query;
  const filter = {};
  if (date) filter.date = date;
  if (status) filter.status = status;

  const reservations = await Reservation.find(filter)
    .populate('table', 'tableNumber capacity')
    .populate('user', 'name email')
    .sort({ date: -1, timeSlot: 1 });

  res.status(200).json({ success: true, count: reservations.length, data: reservations });
});

// @desc    Update any reservation (date, timeSlot, guests, table, status)
// @route   PUT /api/admin/reservations/:id
// @access  Private/Admin
const updateReservation = asyncHandler(async (req, res) => {
  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) throw new ApiError(404, 'Reservation not found');

  const { date, timeSlot, guests, tableId, status } = req.body;

  const nextDate = date || reservation.date;
  const nextTimeSlot = timeSlot || reservation.timeSlot;
  const nextGuests = guests !== undefined ? guests : reservation.guests;
  const nextTableId = tableId || reservation.table.toString();

  if (timeSlot && !TIME_SLOTS.includes(timeSlot)) {
    throw new ApiError(400, `timeSlot must be one of: ${TIME_SLOTS.join(', ')}`);
  }

  if (tableId || guests !== undefined) {
    const table = await Table.findById(nextTableId);
    if (!table) throw new ApiError(404, 'Table not found');
    if (table.capacity < nextGuests) {
      throw new ApiError(400, `Table ${table.tableNumber} only seats ${table.capacity} guests`);
    }
  }

  // If the date/timeSlot/table is changing, make sure the new slot
  // isn't already taken by a different confirmed reservation.
  if (date || timeSlot || tableId) {
    const conflict = await Reservation.findOne({
      _id: { $ne: reservation._id },
      table: nextTableId,
      date: nextDate,
      timeSlot: nextTimeSlot,
      status: 'confirmed',
    });
    if (conflict) {
      throw new ApiError(409, 'That table is already booked for the selected date and time slot');
    }
  }

  reservation.date = nextDate;
  reservation.timeSlot = nextTimeSlot;
  reservation.guests = nextGuests;
  reservation.table = nextTableId;
  if (status) {
    if (!['confirmed', 'cancelled'].includes(status)) {
      throw new ApiError(400, "status must be 'confirmed' or 'cancelled'");
    }
    reservation.status = status;
  }

  await reservation.save();
  const populated = await reservation.populate([
    { path: 'table', select: 'tableNumber capacity' },
    { path: 'user', select: 'name email' },
  ]);

  res.status(200).json({ success: true, data: populated });
});

// @desc    Cancel (or hard delete) any reservation
// @route   DELETE /api/admin/reservations/:id
// @access  Private/Admin
const cancelAnyReservation = asyncHandler(async (req, res) => {
  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) throw new ApiError(404, 'Reservation not found');

  reservation.status = 'cancelled';
  await reservation.save();

  res.status(200).json({ success: true, data: reservation });
});

module.exports = { getAllReservations, updateReservation, cancelAnyReservation };
