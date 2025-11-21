const express = require('express');
const router = express.Router();
const { 
  createStore,
  getStoreProfile,
 updateStore,
  getMyStore,
  addProduct,
 updateProduct,
  deleteProduct,
  getStoreProducts,
 updateProductStock,
 getStoreOrders,
  updateOrderStatus,
  getStoreAnalytics,
  getStoreReviews,
  updateBusinessHours,
  updateDeliveryZones,
  getNearbyCustomers
} = require('../controllers/storeController');
const { authenticateToken, checkAccountStatus, checkStoreApproval } = require('../middleware/auth');
const { 
  validateCreateStore,
  validateUpdateStore,
  validateCreateProduct,
 validateUpdateProduct,
 validateUpdateOrder,
  handleValidationErrors 
} = require('../middleware/validation');

// Create store
router.post('/', authenticateToken, checkAccountStatus, validateCreateStore, createStore);

// Get store profile
router.get('/:id', authenticateToken, checkAccountStatus, getStoreProfile);

// Update store
router.put('/:id', authenticateToken, checkAccountStatus, checkStoreApproval, validateUpdateStore, updateStore);

// Get my store
router.get('/my', authenticateToken, checkAccountStatus, getMyStore);

// Update business hours
router.put('/:storeId/business-hours', authenticateToken, checkAccountStatus, checkStoreApproval, updateBusinessHours);

// Update delivery zones
router.put('/:storeId/delivery-zones', authenticateToken, checkAccountStatus, checkStoreApproval, updateDeliveryZones);

// Get store products
router.get('/:storeId/products', authenticateToken, checkAccountStatus, getStoreProducts);

// Add product
router.post('/:storeId/products', authenticateToken, checkAccountStatus, checkStoreApproval, validateCreateProduct, addProduct);

// Update product
router.put('/:storeId/products/:productId', authenticateToken, checkAccountStatus, checkStoreApproval, validateUpdateProduct, updateProduct);

// Delete product
router.delete('/:storeId/products/:productId', authenticateToken, checkAccountStatus, checkStoreApproval, deleteProduct);

// Update product stock
router.put('/:storeId/products/:productId/stock', authenticateToken, checkAccountStatus, checkStoreApproval, updateProductStock);

// Get store orders
router.get('/:storeId/orders', authenticateToken, checkAccountStatus, checkStoreApproval, getStoreOrders);

// Update order status (store side)
router.put('/:storeId/orders/:orderId/status', authenticateToken, checkAccountStatus, checkStoreApproval, validateUpdateOrder, updateOrderStatus);

// Get store analytics
router.get('/:storeId/analytics', authenticateToken, checkAccountStatus, checkStoreApproval, getStoreAnalytics);

// Get store reviews
router.get('/:storeId/reviews', authenticateToken, checkAccountStatus, getStoreReviews);

// Get nearby customers
router.get('/:storeId/customers/nearby', authenticateToken, checkAccountStatus, checkStoreApproval, getNearbyCustomers);

module.exports = router;
