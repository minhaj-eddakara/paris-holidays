const express = require('express');
const {
  getFleetMonthlyAvailability,
  checkDateRange,
  getBusAvailability,
  getAdminCalendarFeed,
} = require('../controllers/availabilityController');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', getFleetMonthlyAvailability);
router.get('/check', checkDateRange);
router.get('/bus/:busId', getBusAvailability);

// Admin full calendar feed (includes pending requests & maintenance details)
router.get('/admin/calendar', requireAdmin, getAdminCalendarFeed);

module.exports = router;
