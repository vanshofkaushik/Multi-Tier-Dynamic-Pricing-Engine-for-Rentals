const express = require('express');
const router = express.Router();
const {
  createBooking,
  getAllBookings,
  getBookingById,
  updateBookingStatus
} = require('../controllers/bookingController');

const { protect, authorize } = require('../middleware/authMiddleware');

/**
 * Booking Routes
 * Base route: /api/bookings
 */

// Route: /api/bookings
// Booking creation and reads require an authenticated customer or owner.
router.route('/')
  .post(protect, authorize('customer'), createBooking)
  .get(protect, getAllBookings);

// Route: /api/bookings/:id
router.route('/:id')
  .get(protect, getBookingById);

// Route: /api/bookings/:id/status
// Updating booking status is protected for property owners
router.route('/:id/status')
  .patch(protect, authorize('owner'), updateBookingStatus);

module.exports = router;
