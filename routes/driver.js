const express = require('express');
const router = express.Router();
const { 
  getNearbyOrders,
  bidOnOrder,
  updateBidPrice,
  getDriverOrders,
  updateOrderStatus,
  getDriverProfile,
  updateDriverProfile,
  updateAvailability,
  getDriverEarnings,
  getDriverAnalytics,
  acceptOrderBid,
  getBidHistory
} = require('../controllers/driverController');
const { authenticateToken, checkAccountStatus, checkPhoneVerification } = require('../middleware/auth');
const { 
  validateDriverBid,
  validateUpdateOrder,
  handleValidationErrors 
} = require('../middleware/validation');

// Get nearby orders
router.get('/orders/nearby', authenticateToken, checkAccountStatus, checkPhoneVerification, getNearbyOrders);

// Bid on order
router.post('/orders/:orderId/bid', authenticateToken, checkAccountStatus, checkPhoneVerification, validateDriverBid, bidOnOrder);

// Update bid price
router.put('/orders/:orderId/bid', authenticateToken, checkAccountStatus, checkPhoneVerification, validateDriverBid, updateBidPrice);

// Get driver's orders
router.get('/orders', authenticateToken, checkAccountStatus, checkPhoneVerification, getDriverOrders);

// Update order status
router.put('/orders/:orderId/status', authenticateToken, checkAccountStatus, checkPhoneVerification, validateUpdateOrder, updateOrderStatus);

// Get driver profile
router.get('/profile', authenticateToken, checkAccountStatus, getDriverProfile);

// Update driver profile
router.put('/profile', authenticateToken, checkAccountStatus, updateDriverProfile);

// Update availability
router.put('/availability', authenticateToken, checkAccountStatus, updateAvailability);

// Get driver earnings
router.get('/earnings', authenticateToken, checkAccountStatus, getDriverEarnings);

// Get driver analytics
router.get('/analytics', authenticateToken, checkAccountStatus, getDriverAnalytics);

// Accept order bid (when customer accepts driver's bid)
router.post('/orders/:orderId/accept', authenticateToken, checkAccountStatus, acceptOrderBid);

// Get bid history
router.get('/bids', authenticateToken, checkAccountStatus, getBidHistory);

module.exports = router;
