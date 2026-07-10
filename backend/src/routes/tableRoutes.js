const express = require('express');
const { getTables, createTable, updateTable, deleteTable } = require('../controllers/tableController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const schemas = require('../validation/schemas');

const router = express.Router();

router.get('/', protect, getTables);
router.post('/', protect, authorize('admin'), validate({ body: schemas.createTable }), createTable);
router.put('/:id', protect, authorize('admin'), validate({ params: schemas.mongoIdParam, body: schemas.updateTable }), updateTable);
router.delete('/:id', protect, authorize('admin'), validate({ params: schemas.mongoIdParam }), deleteTable);

module.exports = router;
