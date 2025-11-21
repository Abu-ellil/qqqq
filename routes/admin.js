const express = require('express');
const router = express.Router();
const { 
  getAllUsers,
  getUserById,
 updateUserRole,
  updateUserStatus,
  deleteUser,
  getAllStores,
  getStoreById,
  updateStoreStatus,
  deleteStore,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  getSystemAnalytics,
  getUserAnalytics,
  getStoreAnalytics,
  getOrderAnalytics,
  getFinancialAnalytics,
  updateStoreCommission
} = require('../controllers/adminController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// User management
router.get('/users', authenticateToken, authorizeRoles('admin'), getAllUsers);
router.get('/users/:id', authenticateToken, authorizeRoles('admin'), getUserById);
router.put('/users/:id/role', authenticateToken, authorizeRoles('admin'), updateUserRole);
router.put('/users/:id/status', authenticateToken, authorizeRoles('admin'), updateUserStatus);
router.delete('/users/:id', authenticateToken, authorizeRoles('admin'), deleteUser);

// Store management
router.get('/stores', authenticateToken, authorizeRoles('admin'), getAllStores);
router.get('/stores/:id', authenticateToken, authorizeRoles('admin'), getStoreById);
router.put('/stores/:id/status', authenticateToken, authorizeRoles('admin'), updateStoreStatus);
router.put('/stores/:id/commission', authenticateToken, authorizeRoles('admin'), updateStoreCommission);
router.delete('/stores/:id', authenticateToken, authorizeRoles('admin'), deleteStore);

// Order management
router.get('/orders', authenticateToken, authorizeRoles('admin'), getAllOrders);
router.get('/orders/:id', authenticateToken, authorizeRoles('admin'), getOrderById);
router.put('/orders/:id/status', authenticateToken, authorizeRoles('admin'), updateOrderStatus);

// Analytics
router.get('/analytics/system', authenticateToken, authorizeRoles('admin'), getSystemAnalytics);
router.get('/analytics/users', authenticateToken, authorizeRoles('admin'), getUserAnalytics);
router.get('/analytics/stores', authenticateToken, authorizeRoles('admin'), getStoreAnalytics);
router.get('/analytics/orders', authenticateToken, authorizeRoles('admin'), getOrderAnalytics);
router.get('/analytics/financial', authenticateToken, authorizeRoles('admin'), getFinancialAnalytics);

module.exports = router;
