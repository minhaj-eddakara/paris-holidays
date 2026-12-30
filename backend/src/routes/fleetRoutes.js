const express = require('express');
const {
  listBuses,
  getBusDetail,
  updateBus,
  uploadBusImageHandler,
} = require('../controllers/fleetController');
const { requireAdmin } = require('../middleware/auth');
const { uploadBusImage } = require('../middleware/upload');

const router = express.Router();

// Public fleet routes
router.get('/', listBuses);
router.get('/:idOrSlug', getBusDetail);

// Admin-protected fleet management routes
router.get('/admin/all', requireAdmin, listBuses);
router.put('/admin/:id', requireAdmin, updateBus);
router.patch('/admin/:id', requireAdmin, updateBus);
router.post('/admin/:id/image', requireAdmin, uploadBusImage.single('image'), uploadBusImageHandler);

module.exports = router;
