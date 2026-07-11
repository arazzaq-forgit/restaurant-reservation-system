const Joi = require('joi');
const { TIME_SLOTS } = require('../utils/constants');

const dateString = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).message('date must be in YYYY-MM-DD format');

const register = Joi.object({
  name: Joi.string().trim().min(1).max(80).required(),
  email: Joi.string().trim().email().required(),
  password: Joi.string().min(6).max(72).required(),
  role: Joi.string().valid('customer', 'admin').optional(),
});

const login = Joi.object({
  email: Joi.string().trim().email().required(),
  password: Joi.string().required(),
});

const createReservation = Joi.object({
  date: dateString.required(),
  timeSlot: Joi.string().valid(...TIME_SLOTS).required(),
  guests: Joi.number().integer().min(1).max(50).required(),
  tableId: Joi.string().hex().length(24).optional(),
});

const availabilityQuery = Joi.object({
  date: dateString.required(),
  timeSlot: Joi.string().valid(...TIME_SLOTS).required(),
  guests: Joi.number().integer().min(1).max(50).optional(),
});

const createTable = Joi.object({
  tableNumber: Joi.number().integer().min(1).required(),
  capacity: Joi.number().integer().min(1).max(50).required(),
});

const updateTable = Joi.object({
  tableNumber: Joi.number().integer().min(1).optional(),
  capacity: Joi.number().integer().min(1).max(50).optional(),
  isActive: Joi.boolean().optional(),
}).min(1);

const adminUpdateReservation = Joi.object({
  date: dateString.optional(),
  timeSlot: Joi.string().valid(...TIME_SLOTS).optional(),
  guests: Joi.number().integer().min(1).max(50).optional(),
  tableId: Joi.string().hex().length(24).optional(),
  status: Joi.string().valid('confirmed', 'cancelled').optional(),
}).min(1);

const assistantMessage = Joi.object({
  message: Joi.string().trim().min(1).max(500).required(),
});

const mongoIdParam = Joi.object({
  id: Joi.string().hex().length(24).required(),
});

module.exports = {
  register,
  login,
  createReservation,
  availabilityQuery,
  createTable,
  updateTable,
  adminUpdateReservation,
  mongoIdParam,
  assistantMessage,
};
