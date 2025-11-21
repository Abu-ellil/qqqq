const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  target: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'targetModel',
    required: true
  },
  targetModel: {
    type: String,
    required: true,
    enum: ['Store', 'User', 'Product', 'Order']
  },
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  title: {
    type: String,
    maxlength: 100
  },
  comment: {
    type: String,
    maxlength: 1000
 },
  images: [String],
  helpful: {
    count: { type: Number, default: 0 },
    users: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
  },
  response: {
    text: String,
    respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    respondedAt: Date
 },
  isVerified: {
    type: Boolean,
    default: false // verified purchase
  },
  tags: [String],
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'hidden'],
    default: 'pending'
  },
  reported: {
    isReported: { type: Boolean, default: false },
    reports: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      reason: String,
      reportedAt: Date
    }]
  }
}, {
  timestamps: true
});

// Indexes for better query performance
reviewSchema.index({ user: 1 });
reviewSchema.index({ target: 1 });
reviewSchema.index({ targetModel: 1 });
reviewSchema.index({ rating: 1 });
reviewSchema.index({ createdAt: -1 });
reviewSchema.index({ status: 1 });
reviewSchema.index({ order: 1 });

// Virtual for helpful percentage
reviewSchema.virtual('helpfulPercentage').get(function() {
  if (this.helpful.count === 0) return 0;
 return Math.round((this.helpful.users.length / this.helpful.count) * 100);
});

// Virtual for review age
reviewSchema.virtual('reviewAge').get(function() {
  return Date.now() - this.createdAt;
});

module.exports = mongoose.model('Review', reviewSchema);
