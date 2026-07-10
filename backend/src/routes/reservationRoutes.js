const express = require('express');
const {
  checkAvailability,
  createReservation,
  getMyReservations,
  cancelMyReservation,
} = require('../controllers/reservationController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const schemas = require('../validation/schemas');

const router = express.Router();

// All reservation routes require authentication. Booking is restricted to
// the 'customer' role (admins manage reservations via /api/admin routes).
router.get('/availability', protect, validate({ query: schemas.availabilityQuery }), checkAvailability);
router.post('/', protect, authorize('customer'), validate({ body: schemas.createReservation }), createReservation);
router.get('/my', protect, authorize('customer'), getMyReservations);
router.delete('/:id', protect, authorize('customer'), validate({ params: schemas.mongoIdParam }), cancelMyReservation);

module.exports = router;
