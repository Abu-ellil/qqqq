const express = require('express');
const router = express.Router();
const { register, verifyOTP, login, refreshToken, getProfile, updateProfile, resendOTP } = require('../controllers/authController');
const { validateRegister, validateLogin, validateUpdateProfile, validatePhone, handleValidationErrors } = require('../middleware/validation');
const { authenticateToken } = require('../middleware/auth');

// Register new user
router.post('/register', validateRegister, register);

// Verify OTP
router.post('/verify-otp', validatePhone, handleValidationErrors, verifyOTP);

// Login
router.post('/login', validateLogin, login);

// Refresh token
router.post('/refresh-token', refreshToken);

// Resend OTP
router.post('/resend-otp', validatePhone, handleValidationErrors, resendOTP);

// Get user profile (protected)
router.get('/profile', authenticateToken, getProfile);

// Update user profile (protected)
router.put('/profile', authenticateToken, validateUpdateProfile, updateProfile);

module.exports = router;
