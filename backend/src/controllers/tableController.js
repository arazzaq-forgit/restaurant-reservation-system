const Table = require('../models/Table');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { TIME_SLOTS } = require('../utils/constants');

// @desc    List all tables (active by default)
// @route   GET /api/tables
// @access  Private (any authenticated role) - customers need this to book
const getTables = asyncHandler(async (req, res) => {
  const filter = req.query.includeInactive === 'true' ? {} : { isActive: true };
  const tables = await Table.find(filter).sort({ tableNumber: 1 });
  res.status(200).json({ success: true, count: tables.length, data: tables, timeSlots: TIME_SLOTS });
});

// @desc    Create a new table
// @route   POST /api/tables
// @access  Private/Admin
const createTable = asyncHandler(async (req, res) => {
  const { tableNumber, capacity } = req.body;

  if (tableNumber === undefined || capacity === undefined) {
    throw new ApiError(400, 'tableNumber and capacity are required');
  }

  const table = await Table.create({ tableNumber, capacity });
  res.status(201).json({ success: true, data: table });
});

// @desc    Update a table (capacity, active status, number)
// @route   PUT /api/tables/:id
// @access  Private/Admin
const updateTable = asyncHandler(async (req, res) => {
  const table = await Table.findById(req.params.id);
  if (!table) throw new ApiError(404, 'Table not found');

  const { tableNumber, capacity, isActive } = req.body;
  if (tableNumber !== undefined) table.tableNumber = tableNumber;
  if (capacity !== undefined) table.capacity = capacity;
  if (isActive !== undefined) table.isActive = isActive;

  await table.save();
  res.status(200).json({ success: true, data: table });
});

// @desc    Delete a table
// @route   DELETE /api/tables/:id
// @access  Private/Admin
const deleteTable = asyncHandler(async (req, res) => {
  const table = await Table.findById(req.params.id);
  if (!table) throw new ApiError(404, 'Table not found');

  await table.deleteOne();
  res.status(200).json({ success: true, message: 'Table deleted' });
});

module.exports = { getTables, createTable, updateTable, deleteTable };
