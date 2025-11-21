const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    required: true,
    unique: true,
    uppercase: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  store: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: true
  },
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  items: [{
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    name: String,
    price: Number,
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    total: Number,
    notes: String
 }],
  subtotal: {
    type: Number,
    required: true,
    default: 0
  },
  tax: {
    type: Number,
    default: 0
  },
  deliveryFee: {
    type: Number,
    default: 0
  },
  serviceFee: {
    type: Number,
    default: 0
  },
  discount: {
    type: Number,
    default: 0
  },
  total: {
    type: Number,
    required: true,
    default: 0
  },
  payment: {
    method: {
      type: String,
      enum: ['cash', 'card', 'wallet', 'digital_wallet', 'bank_transfer']
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'refunded'],
      default: 'pending'
    },
    transactionId: String,
    amount: Number,
    paidAt: Date
  },
  deliveryAddress: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String,
    coordinates: {
      lat: Number,
      lng: Number
    },
    instructions: String
  },
  status: {
    type: String,
    enum: [
      'pending', 'confirmed', 'preparing', 'ready_for_pickup', 'picked_up',
      'in_transit', 'delivered', 'cancelled', 'refunded', 'returned'
    ],
    default: 'pending'
  },
  driverBids: [{
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    price: Number,
    estimatedTime: Number, // in minutes
    notes: String,
    createdAt: {
      type: Date,
      default: Date.now
    },
    accepted: {
      type: Boolean,
      default: false
    }
  }],
  acceptedBid: {
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    price: Number,
    estimatedTime: Number,
    acceptedAt: Date
  },
  scheduledAt: Date, // for scheduled orders
  estimatedDeliveryTime: Date,
  actualDeliveryTime: Date,
  deliveryTime: {
    estimated: Date,
    actual: Date,
    difference: Number // in minutes
  },
  customerRating: {
    rating: Number,
    comment: String,
    createdAt: Date
  },
  driverRating: {
    rating: Number,
    comment: String,
    createdAt: Date
  },
  storeRating: {
    rating: Number,
    comment: String,
    createdAt: Date
 },
  cancellation: {
    reason: String,
    cancelledBy: String, // customer, store, admin
    cancelledAt: Date,
    refundAmount: Number,
    refundStatus: String
  },
  priority: {
    type: String,
    enum: ['normal', 'high', 'urgent'],
    default: 'normal'
  },
  specialInstructions: String,
 isScheduled: {
    type: Boolean,
    default: false
  },
  notifications: [{
    type: String,
    message: String,
    sentAt: Date,
    read: { type: Boolean, default: false }
  }],
  locationHistory: [{
    status: String,
    coordinates: {
      lat: Number,
      lng: Number
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    driver: mongoose.Schema.Types.ObjectId
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for better query performance
orderSchema.index({ customer: 1 });
orderSchema.index({ store: 1 });
orderSchema.index({ driver: 1 });
orderSchema.index({ orderNumber: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ 'deliveryAddress.coordinates': '2dsphere' });
orderSchema.index({ scheduledAt: 1 });
orderSchema.index({ priority: 1 });

// Virtual for order total items
orderSchema.virtual('totalItems').get(function() {
  return this.items.reduce((total, item) => total + item.quantity, 0);
});

// Virtual for order completion time
orderSchema.virtual('completionTime').get(function() {
  if (this.actualDeliveryTime && this.createdAt) {
    return (this.actualDeliveryTime - this.createdAt) / (1000 * 60); // in minutes
 }
  return null;
});

// Virtual for order status timeline
orderSchema.virtual('statusTimeline').get(function() {
 const timeline = [];
  if (this.locationHistory) {
    this.locationHistory.forEach(location => {
      timeline.push({
        status: location.status,
        time: location.timestamp,
        coordinates: location.coordinates
      });
    });
  }
  return timeline;
});

// Update timestamp before saving
orderSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Order', orderSchema);
