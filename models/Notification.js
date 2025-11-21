const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true,
    maxlength: 200
  },
  message: {
    type: String,
    required: true,
    maxlength: 1000
 },
  type: {
    type: String,
    enum: [
      'order_status', 'delivery_update', 'payment', 'promotion',
      'system', 'security', 'rating', 'review', 'cancellation',
      'driver_assignment', 'store_update', 'subscription', 'reminder'
    ],
    required: true
  },
  category: {
    type: String,
    enum: ['urgent', 'important', 'normal', 'promotional'],
    default: 'normal'
  },
  priority: {
    type: Number,
    default: 1, // 1-5 scale
    min: 1,
    max: 5
  },
  data: {
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    storeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Store' },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    extra: mongoose.Schema.Types.Mixed // Additional data
  },
  read: {
    type: Boolean,
    default: false
  },
  readAt: Date,
  delivered: {
    email: { type: Boolean, default: false },
    sms: { type: Boolean, default: false },
    push: { type: Boolean, default: false }
  },
  deliveredAt: {
    email: Date,
    sms: Date,
    push: Date
  },
  expiresAt: Date,
  action: {
    type: String, // Action to take when notification is clicked
    url: String,   // URL to redirect to
    deepLink: String // Mobile deep link
  },
  channel: [{
    type: String,
    enum: ['email', 'sms', 'push', 'in_app'],
    required: true
  }]
}, {
  timestamps: true
});

// Indexes for better query performance
notificationSchema.index({ user: 1 });
notificationSchema.index({ type: 1 });
notificationSchema.index({ read: 1 });
notificationSchema.index({ priority: 1 });
notificationSchema.index({ createdAt: -1 });
notificationSchema.index({ expiresAt: 1 });
notificationSchema.index({ user: 1, read: 1 }); // For unread notifications by user

// Virtual for notification age
notificationSchema.virtual('age').get(function() {
  return Date.now() - this.createdAt;
});

// Virtual for time since created
notificationSchema.virtual('timeAgo').get(function() {
  const now = new Date();
  const diff = now - this.createdAt;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return 'Just now';
});

// TTL index for automatic cleanup of old notifications
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 259200 }); // 30 days

module.exports = mongoose.model('Notification', notificationSchema);
