const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true
 },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  store: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'USD',
    uppercase: true
  },
  method: {
    type: String,
    enum: ['cash', 'card', 'wallet', 'digital_wallet', 'bank_transfer', 'stripe', 'paypal'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'refunded', 'cancelled'],
    default: 'pending'
  },
  gateway: {
    type: String,
    enum: ['stripe', 'paypal', 'razorpay', 'paystack', 'custom']
  },
  gatewayTransactionId: String,
  gatewayResponse: mongoose.Schema.Types.Mixed,
  fees: {
    platform: {
      amount: { type: Number, default: 0 },
      percentage: { type: Number, default: 0 }
    },
    driver: {
      amount: { type: Number, default: 0 },
      percentage: { type: Number, default: 0 }
    },
    tax: {
      amount: { type: Number, default: 0 },
      percentage: { type: Number, default: 0 }
    }
  },
  breakdown: {
    subtotal: Number,
    tax: Number,
    deliveryFee: Number,
    serviceFee: Number,
    discount: Number,
    total: Number
  },
  walletUsed: {
    amount: { type: Number, default: 0 },
    transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Wallet' }
  },
  refund: {
    isRefunded: { type: Boolean, default: false },
    refundedAmount: Number,
    refundedAt: Date,
    refundReason: String,
    refundTransactionId: String
  },
  metadata: {
    userAgent: String,
    ipAddress: String,
    deviceInfo: String
  },
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User' // Admin or system user who processed
  }
}, {
  timestamps: true
});

// Indexes for better query performance
paymentSchema.index({ orderId: 1 });
paymentSchema.index({ user: 1 });
paymentSchema.index({ store: 1 });
paymentSchema.index({ status: 1 });
paymentSchema.index({ method: 1 });
paymentSchema.index({ createdAt: -1 });
paymentSchema.index({ gatewayTransactionId: 1 });

// Virtual for net amount (after fees)
paymentSchema.virtual('netAmount').get(function() {
  return this.amount - (this.fees.platform.amount + this.fees.driver.amount + this.fees.tax.amount);
});

// Virtual for payment completion time
paymentSchema.virtual('processingTime').get(function() {
  if (this.status === 'completed' && this.updatedAt && this.createdAt) {
    return (this.updatedAt - this.createdAt) / 100; // in seconds
  }
 return null;
});

module.exports = mongoose.model('Payment', paymentSchema);
