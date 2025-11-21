// Export all models for easy import
const User = require('./User');
const Store = require('./Store');
const Product = require('./Product');
const Order = require('./Order');
const Review = require('./Review');
const Favorite = require('./Favorite');
const Wallet = require('./Wallet');
const Notification = require('./Notification');
const Payment = require('./Payment');

module.exports = {
  User,
  Store,
  Product,
  Order,
  Review,
  Favorite,
  Wallet,
  Notification,
  Payment
};
