const jwt = require('jsonwebtoken');
const { User } = require('../models');
require('dotenv').config();

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token is required'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.status === 'suspended' || user.status === 'banned') {
      return res.status(403).json({
        success: false,
        message: 'Account is suspended or banned'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(403).json({
        success: false,
        message: 'Invalid token'
      });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(403).json({
        success: false,
        message: 'Token expired'
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Authentication error',
      error: error.message
    });
  }
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required roles: ${roles.join(', ')}`
      });
    }

    next();
  };
};

const authorizeSelfOrAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }

  const { id } = req.params;
  const userId = req.user._id.toString();

  if (userId === id || req.user.role === 'admin') {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Can only access own data or admin required'
    });
 }
};

const checkAccountStatus = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
 }

  if (req.user.status === 'pending') {
    return res.status(403).json({
      success: false,
      message: 'Account pending approval. Please wait for admin approval.'
    });
  }

  if (req.user.status === 'suspended') {
    return res.status(403).json({
      success: false,
      message: 'Account suspended'
    });
  }

  if (req.user.status === 'banned') {
    return res.status(403).json({
      success: false,
      message: 'Account banned'
    });
  }

 next();
};

const checkPhoneVerification = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }

  if (!req.user.isPhoneVerified) {
    return res.status(403).json({
      success: false,
      message: 'Phone number must be verified'
    });
  }

 next();
};

const checkStoreApproval = async (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
 }

  if (req.user.role === 'store_owner' && req.user.storeInfo && req.user.storeInfo.storeId) {
    const store = await Store.findById(req.user.storeInfo.storeId);
    if (store && store.status !== 'approved') {
      return res.status(403).json({
        success: false,
        message: 'Store not approved yet'
      });
    }
 }

  next();
};

module.exports = {
  authenticateToken,
  authorizeRoles,
  authorizeSelfOrAdmin,
  checkAccountStatus,
  checkPhoneVerification,
  checkStoreApproval
};
