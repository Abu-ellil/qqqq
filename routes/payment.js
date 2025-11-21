const express = require('express');
const router = express.Router();
const { 
  createPaymentIntent,
  processPayment,
  getPaymentMethods,
  addPaymentMethod,
  getWalletBalance,
  addFundsToWallet,
 processRefund,
  getTransactionHistory
} = require('../controllers/paymentController');
const { authenticateToken, checkAccountStatus } = require('../middleware/auth');

// Create payment intent
router.post('/intent', authenticateToken, checkAccountStatus, createPaymentIntent);

// Process payment
router.post('/', authenticateToken, checkAccountStatus, processPayment);

// Get payment methods
router.get('/methods', authenticateToken, checkAccountStatus, getPaymentMethods);

// Add payment method
router.post('/methods', authenticateToken, checkAccountStatus, addPaymentMethod);

// Get wallet balance
router.get('/wallet', authenticateToken, checkAccountStatus, getWalletBalance);

// Add funds to wallet
router.post('/wallet/add-funds', authenticateToken, checkAccountStatus, addFundsToWallet);

// Process refund
router.post('/refund', authenticateToken, checkAccountStatus, processRefund);

// Get transaction history
router.get('/transactions', authenticateToken, checkAccountStatus, getTransactionHistory);

module.exports = router;
