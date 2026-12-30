const express = require('express');
const {
  createBookingRequest,
  markWhatsAppOpened,
  trackBooking,
  getDashboardOverview,
  listBookingRequests,
  getBookingDetail,
  assignAndConfirm,
  createManualBooking,
  rescheduleBooking,
  rejectBooking,
  cancelBooking,
  completeBooking,
  listNotifications,
  markNotificationsRead,
} = require('../controllers/bookingController');
const { requireAdmin } = require('../middleware/auth');
const { bookingLimiter, trackingLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

// Public customer enquiry & verified tracking
router.post('/requests', bookingLimiter, createBookingRequest);
router.post('/requests/:bookingReference/whatsapp-opened', bookingLimiter, markWhatsAppOpened);
router.post('/track', trackingLimiter, trackBooking);

// Owner admin dashboard & workflow routes
router.get('/admin/overview', requireAdmin, getDashboardOverview);
router.get('/admin/notifications', requireAdmin, listNotifications);
router.patch('/admin/notifications/read-all', requireAdmin, markNotificationsRead);
router.post('/admin/manual', requireAdmin, createManualBooking);
router.get('/admin/requests', requireAdmin, listBookingRequests);
router.get('/admin/requests/:id', requireAdmin, getBookingDetail);
router.post('/admin/requests/:id/confirm', requireAdmin, assignAndConfirm);
router.put('/admin/requests/:id/reschedule', requireAdmin, rescheduleBooking);
router.post('/admin/requests/:id/reject', requireAdmin, rejectBooking);
router.post('/admin/requests/:id/cancel', requireAdmin, cancelBooking);
router.post('/admin/requests/:id/complete', requireAdmin, completeBooking);

module.exports = router;
