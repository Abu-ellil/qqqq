const { body, param, query, validationResult } = require('express-validator');
const { User, Store, Product, Order } = require('../models');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

const validateRegister = [
  body('phone').isMobilePhone().withMessage('Invalid phone number'),
  body('email').optional().isEmail().withMessage('Invalid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('firstName').trim().isLength({ min: 2 }).withMessage('First name is required'),
  body('lastName').trim().isLength({ min: 2 }).withMessage('Last name is required'),
  body('role').isIn(['customer', 'driver', 'store_owner', 'service_provider']).withMessage('Invalid role'),
  handleValidationErrors
];

const validateLogin = [
  body('phone').isMobilePhone().withMessage('Invalid phone number'),
  body('password').exists().withMessage('Password is required'),
  handleValidationErrors
];

const validateUpdateProfile = [
  body('firstName').optional().trim().isLength({ min: 2 }).withMessage('First name must be at least 2 characters'),
  body('lastName').optional().trim().isLength({ min: 2 }).withMessage('Last name must be at least 2 characters'),
  body('email').optional().isEmail().withMessage('Invalid email'),
  body('phone').optional().isMobilePhone().withMessage('Invalid phone number'),
  body('address').optional().isObject().withMessage('Address must be an object'),
  handleValidationErrors
];

const validateCreateStore = [
  body('name').trim().isLength({ min: 3 }).withMessage('Store name must be at least 3 characters'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Description must be less than 500 characters'),
  body('category').isIn([
    'grocery', 'pharmacy', 'electronics', 'clothing', 'restaurant',
    'bakery', 'butcher', 'fish_market', 'organic', 'general',
    'cosmetics', 'pet_store', 'hardware', 'bookstore', 'other'
  ]).withMessage('Invalid store category'),
  body('address').isObject().withMessage('Address is required'),
  body('address.street').trim().notEmpty().withMessage('Street address is required'),
  body('address.city').trim().notEmpty().withMessage('City is required'),
  body('address.state').trim().notEmpty().withMessage('State is required'),
  body('address.country').trim().notEmpty().withMessage('Country is required'),
  handleValidationErrors
];

const validateUpdateStore = [
  body('name').optional().trim().isLength({ min: 3 }).withMessage('Store name must be at least 3 characters'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Description must be less than 500 characters'),
  body('category').optional().isIn([
    'grocery', 'pharmacy', 'electronics', 'clothing', 'restaurant',
    'bakery', 'butcher', 'fish_market', 'organic', 'general',
    'cosmetics', 'pet_store', 'hardware', 'bookstore', 'other'
  ]).withMessage('Invalid store category'),
  body('address').optional().isObject().withMessage('Address must be an object'),
  handleValidationErrors
];

const validateCreateProduct = [
  body('name').trim().isLength({ min: 3 }).withMessage('Product name must be at least 3 characters'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Description must be less than 500 characters'),
  body('category').isIn([
    'fruits_vegetables', 'dairy', 'meat_fish', 'bakery', 'beverages',
    'snacks', 'frozen', 'canned_goods', 'personal_care', 'household',
    'baby_items', 'pet_supplies', 'pharmacy', 'organic', 'gluten_free',
    'vegetarian', 'vegan', 'other'
  ]).withMessage('Invalid product category'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('unit').isIn(['kg', 'g', 'lb', 'oz', 'piece', 'pack', 'bottle', 'can', 'other']).withMessage('Invalid unit'),
  body('inStock').optional().isBoolean().withMessage('inStock must be a boolean'),
  body('stockQuantity').optional().isInt({ min: 0 }).withMessage('Stock quantity must be a positive number'),
  handleValidationErrors
];

const validateUpdateProduct = [
  body('name').optional().trim().isLength({ min: 3 }).withMessage('Product name must be at least 3 characters'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Description must be less than 500 characters'),
  body('category').optional().isIn([
    'fruits_vegetables', 'dairy', 'meat_fish', 'bakery', 'beverages',
    'snacks', 'frozen', 'canned_goods', 'personal_care', 'household',
    'baby_items', 'pet_supplies', 'pharmacy', 'organic', 'gluten_free',
    'vegetarian', 'vegan', 'other'
  ]).withMessage('Invalid product category'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('unit').optional().isIn(['kg', 'g', 'lb', 'oz', 'piece', 'pack', 'bottle', 'can', 'other']).withMessage('Invalid unit'),
  body('inStock').optional().isBoolean().withMessage('inStock must be a boolean'),
  body('stockQuantity').optional().isInt({ min: 0 }).withMessage('Stock quantity must be a positive number'),
  handleValidationErrors
];

const validateCreateOrder = [
  body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
  body('items.*.product').isMongoId().withMessage('Valid product ID is required'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('deliveryAddress').isObject().withMessage('Delivery address is required'),
  body('deliveryAddress.street').trim().notEmpty().withMessage('Street address is required'),
  body('deliveryAddress.city').trim().notEmpty().withMessage('City is required'),
  body('deliveryAddress.state').trim().notEmpty().withMessage('State is required'),
  body('deliveryAddress.country').trim().notEmpty().withMessage('Country is required'),
  handleValidationErrors
];

const validateUpdateOrder = [
  body('status').optional().isIn([
    'pending', 'confirmed', 'preparing', 'ready_for_pickup', 'picked_up',
    'in_transit', 'delivered', 'cancelled', 'refunded', 'returned'
  ]).withMessage('Invalid order status'),
  body('driver').optional().isMongoId().withMessage('Valid driver ID is required'),
  handleValidationErrors
];

const validateReview = [
  body('target').isMongoId().withMessage('Valid target ID is required'),
  body('targetModel').isIn(['Store', 'User', 'Product', 'Order']).withMessage('Invalid target model'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').optional().trim().isLength({ max: 1000 }).withMessage('Comment must be less than 1000 characters'),
  handleValidationErrors
];

const validateDriverBid = [
  body('price').isFloat({ min: 0 }).withMessage('Bid price must be a positive number'),
  body('estimatedTime').isInt({ min: 1 }).withMessage('Estimated time must be at least 1 minute'),
  body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes must be less than 500 characters'),
  handleValidationErrors
];

const validateUserId = [
  param('id').isMongoId().withMessage('Valid user ID is required'),
  handleValidationErrors
];

const validateStoreId = [
  param('id').isMongoId().withMessage('Valid store ID is required'),
  handleValidationErrors
];

const validateProductId = [
  param('id').isMongoId().withMessage('Valid product ID is required'),
  handleValidationErrors
];

const validateOrderId = [
  param('id').isMongoId().withMessage('Valid order ID is required'),
  handleValidationErrors
];

const validatePhone = [
  body('phone').isMobilePhone().withMessage('Invalid phone number'),
  handleValidationErrors
];

const validateEmail = [
  body('email').isEmail().withMessage('Invalid email'),
  handleValidationErrors
];

module.exports = {
  validateRegister,
  validateLogin,
  validateUpdateProfile,
  validateCreateStore,
  validateUpdateStore,
  validateCreateProduct,
  validateUpdateProduct,
  validateCreateOrder,
  validateUpdateOrder,
  validateReview,
  validateDriverBid,
  validateUserId,
  validateStoreId,
  validateProductId,
  validateOrderId,
 validatePhone,
  validateEmail,
  handleValidationErrors
};
