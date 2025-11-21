const { User } = require('../models');
const { generateToken, generateRefreshToken } = require('../utils/auth');
const SMSService = require('../utils/smsService');
const EmailService = require('../utils/emailService');
const crypto = require('crypto');

// Generate OTP
const generateOTP = () => {
  return crypto.randomInt(1000, 999999).toString();
};

// Register new user
const register = async (req, res) => {
  try {
    const { phone, email, password, firstName, lastName, role } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ phone }, { email: email ? email : null }]
    }).collation({ locale: 'en', strength: 2 }); // Case insensitive

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this phone number or email'
      });
    }

    // Create new user
    const user = new User({
      phone,
      email,
      password,
      firstName,
      lastName,
      role: role || 'customer'
    });

    await user.save();

    // Generate OTP for verification
    const otp = generateOTP();
    user.verificationOTP = otp;
    user.verificationOTPExpiry = Date.now() + 5 * 60 * 1000; // 5 minutes
    await user.save();

    // Send OTP via SMS
    const smsResult = await SMSService.sendOTP(phone, otp);
    if (!smsResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to send verification SMS',
        error: smsResult.error
      });
    }

    // Send verification email if email provided
    if (email) {
      await EmailService.sendVerificationEmail(email, otp);
    }

    res.status(201).json({
      success: true,
      message: 'User registered successfully. Please verify your phone number.',
      user: {
        id: user._id,
        phone: user.phone,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        status: user.status
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Registration failed',
      error: error.message
    });
  }
};

// Verify OTP
const verifyOTP = async (req, res) => {
  try {
    const { phone, otp } = req.body;

    const user = await User.findOne({ phone });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.verificationOTP !== otp) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP'
      });
    }

    if (user.verificationOTPExpiry < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'OTP expired'
      });
    }

    // Mark phone as verified
    user.isPhoneVerified = true;
    user.verificationOTP = undefined;
    user.verificationOTPExpiry = undefined;
    user.status = 'active'; // Set to active after verification
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Phone number verified successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'OTP verification failed',
      error: error.message
    });
  }
};

// Login user
const login = async (req, res) => {
  try {
    const { phone, password } = req.body;

    const user = await User.findOne({ phone });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    if (user.isLocked()) {
      return res.status(403).json({
        success: false,
        message: 'Account is temporarily locked due to multiple failed login attempts'
      });
    }

    if (!user.isPhoneVerified) {
      return res.status(403).json({
        success: false,
        message: 'Phone number not verified'
      });
    }

    if (user.status === 'pending') {
      return res.status(403).json({
        success: false,
        message: 'Account pending approval'
      });
    }

    if (user.status === 'suspended' || user.status === 'banned') {
      return res.status(403).json({
        success: false,
        message: 'Account is suspended or banned'
      });
    }

    // Reset login attempts
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    user.lastLogin = new Date();
    await user.save();

    // Generate tokens
    const token = generateToken({
      userId: user._id,
      role: user.role
    });

    const refreshToken = generateRefreshToken({
      userId: user._id,
      role: user.role
    });

    res.status(200).json({
      success: true,
      message: 'Login successful',
      user: {
        id: user._id,
        phone: user.phone,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        status: user.status,
        isPhoneVerified: user.isPhoneVerified,
        profileImage: user.profileImage,
        walletBalance: user.walletBalance
      },
      token,
      refreshToken
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
};

// Refresh token
const refreshToken = async (req, res) => {
 try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token is required'
      });
    }

    const decoded = require('../utils/auth').verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found'
      });
    }

    const newToken = generateToken({
      userId: user._id,
      role: user.role
    });

    res.status(200).json({
      success: true,
      token: newToken
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Token refresh failed',
      error: error.message
    });
  }
};

// Get user profile
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    
    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get profile',
      error: error.message
    });
  }
};

// Update user profile
const updateProfile = async (req, res) => {
  try {
    const { firstName, lastName, email, phone, address, dateOfBirth, gender } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update fields
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (email) user.email = email;
    if (phone) user.phone = phone;
    if (address) user.address = address;
    if (dateOfBirth) user.dateOfBirth = dateOfBirth;
    if (gender) user.gender = gender;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: user.toObject()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Profile update failed',
      error: error.message
    });
  }
};

// Resend OTP
const resendOTP = async (req, res) => {
  try {
    const { phone } = req.body;

    const user = await User.findOne({ phone });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const otp = generateOTP();
    user.verificationOTP = otp;
    user.verificationOTPExpiry = Date.now() + 5 * 60 * 1000; // 5 minutes
    await user.save();

    const smsResult = await SMSService.sendOTP(phone, otp);
    if (!smsResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to send verification SMS',
        error: smsResult.error
      });
    }

    res.status(200).json({
      success: true,
      message: 'OTP sent successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to resend OTP',
      error: error.message
    });
  }
};

module.exports = {
  register,
  verifyOTP,
  login,
  refreshToken,
  getProfile,
  updateProfile,
  resendOTP
};
