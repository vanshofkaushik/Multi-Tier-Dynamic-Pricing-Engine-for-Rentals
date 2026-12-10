const express = require('express');
const router = express.Router();
const {
  calculateQuote,
  getPricingHistory,
  approvePrice
} = require('../controllers/pricingController');

const { protect, authorize } = require('../middleware/authMiddleware');

/**
 * Dynamic Pricing Routes
 * Base route: /api/pricing
 */

// Route: GET /api/pricing/:propertyId/history (owning owner only)
router.get('/:propertyId/history', protect, authorize('owner'), getPricingHistory);

// Route: POST /api/pricing/:propertyId/approve (owning owner only)
router.post('/:propertyId/approve', protect, authorize('owner'), approvePrice);

// Route: GET /api/pricing/:propertyId?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD
router.get('/:propertyId', calculateQuote);

module.exports = router;
