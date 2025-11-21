const express = require('express');
const router = express.Router();
const { 
 getNearbyStores, 
  searchProducts, 
  createOrder, 
  getCustomerOrders, 
  getOrderDetails,
  addToFavorites,
  removeFromFavorites,
  getFavorites,
  addReview,
  getStoreReviews,
  getDriverReviews,
  cancelOrder,
  getCustomerProfile,
  updateCustomerProfile
} = require('../controllers/customerController');
const { authenticateToken, checkAccountStatus, checkPhoneVerification } = require('../middleware/auth');
const { 
  validateCreateOrder, 
  validateUpdateOrder, 
  validateReview, 
  handleValidationErrors 
} = require('../middleware/validation');

// Get nearby stores
router.get('/stores/nearby', authenticateToken, checkAccountStatus, getNearbyStores);

// Search products
router.get('/products/search', authenticateToken, checkAccountStatus, searchProducts);

// Create order
router.post('/orders', authenticateToken, checkAccountStatus, checkPhoneVerification, validateCreateOrder, createOrder);

// Get customer orders
router.get('/orders', authenticateToken, checkAccountStatus, getCustomerOrders);

// Get order details
router.get('/orders/:id', authenticateToken, checkAccountStatus, getOrderDetails);

// Cancel order
router.put('/orders/:id/cancel', authenticateToken, checkAccountStatus, cancelOrder);

// Add to favorites
router.post('/favorites', authenticateToken, checkAccountStatus, addToFavorites);

// Remove from favorites
router.delete('/favorites', authenticateToken, checkAccountStatus, removeFromFavorites);

// Get favorites
router.get('/favorites', authenticateToken, checkAccountStatus, getFavorites);

// Add review
router.post('/reviews', authenticateToken, checkAccountStatus, validateReview, addReview);

// Get store reviews
router.get('/reviews/store/:storeId', authenticateToken, checkAccountStatus, getStoreReviews);

// Get driver reviews
router.get('/reviews/driver/:driverId', authenticateToken, checkAccountStatus, getDriverReviews);

// Get customer profile
router.get('/profile', authenticateToken, checkAccountStatus, getCustomerProfile);

// Update customer profile
router.put('/profile', authenticateToken, checkAccountStatus, updateCustomerProfile);

module.exports = router;
