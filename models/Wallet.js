const mongoose = require('mongoose');

const walletSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  balance: {
    type: Number,
    default: 0,
    min: 0
  },
  currency: {
    type: String,
    default: 'USD',
    uppercase: true
  },
  transactions: [{
    type: {
      type: String,
      enum: [
        'credit', 'debit', 'order_payment', 'refund', 'cashback',
        'referral_bonus', 'withdrawal', 'deposit', 'commission',
        'driver_earnings', 'admin_adjustment'
      ],
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    balanceBefore: Number,
    balanceAfter: Number,
    description: String,
    reference: String, // order id, transaction id, etc.
    relatedTo: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'transactions.refModel'
    },
    refModel: {
      type: String,
      enum: ['Order', 'User', 'Store', 'Admin']
    },
    status: {
      type: String,
      enum: ['completed', 'pending', 'failed', 'reversed'],
      default: 'completed'
    },
    metadata: {
      paymentMethod: String,
      gateway: String,
      transactionId: String
    }
  }],
  totalEarned: {
    type: Number,
    default: 0
  },
  totalSpent: {
    type: Number,
    default: 0
 },
  totalRefunded: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for better query performance
walletSchema.index({ user: 1 });
walletSchema.index({ balance: 1 });
walletSchema.index({ 'transactions.type': 1 });
walletSchema.index({ 'transactions.createdAt': -1 });
walletSchema.index({ isActive: 1 });

// Virtual for available balance (excluding pending transactions)
walletSchema.virtual('availableBalance').get(function() {
  return this.balance;
});

// Virtual for transaction count
walletSchema.virtual('transactionCount').get(function() {
  return this.transactions.length;
});

// Virtual for recent transactions
walletSchema.virtual('recentTransactions').get(function() {
  return this.transactions.slice(-10); // Last 10 transactions
});

module.exports = mongoose.model('Wallet', walletSchema);
