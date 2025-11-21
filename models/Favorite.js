const mongoose = require('mongoose');

const favoriteSchema = new mongoose.Schema({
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
    enum: ['Store', 'Product']
  },
  category: {
    type: String,
    enum: ['favorite', 'wishlist', 'bookmark'],
    default: 'favorite'
  }
}, {
  timestamps: true
});

// Indexes for better query performance
favoriteSchema.index({ user: 1 });
favoriteSchema.index({ target: 1 });
favoriteSchema.index({ targetModel: 1 });
favoriteSchema.index({ category: 1 });
favoriteSchema.index({ user: 1, target: 1 }, { unique: true }); // Prevent duplicate favorites

module.exports = mongoose.model('Favorite', favoriteSchema);
