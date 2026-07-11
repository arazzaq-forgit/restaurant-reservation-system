const express = require('express');
const {
  getAllReservations,
  updateReservation,
  cancelAnyReservation,
  getAnalytics,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const schemas = require('../validation/schemas');

const router = express.Router();

// Every route here is admin-only.
router.use(protect, authorize('admin'));

router.get('/reservations', getAllReservations);
router.get('/analytics', getAnalytics);
router.put('/reservations/:id', validate({ params: schemas.mongoIdParam, body: schemas.adminUpdateReservation }), updateReservation);
router.delete('/reservations/:id', validate({ params: schemas.mongoIdParam }), cancelAnyReservation);

module.exports = router;
