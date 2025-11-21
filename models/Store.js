const mongoose = require('mongoose');

const storeSchema = new mongoose.Schema({
 name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  description: {
    type: String,
    maxlength: 500
  },
  category: {
    type: String,
    required: true,
    enum: [
      'grocery', 'pharmacy', 'electronics', 'clothing', 'restaurant',
      'bakery', 'butcher', 'fish_market', 'organic', 'general',
      'cosmetics', 'pet_store', 'hardware', 'bookstore', 'other'
    ]
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  contact: {
    phone: String,
    email: String,
    website: String
  },
  businessHours: [{
    day: {
      type: String,
      enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    },
    open: String, // HH:MM format
    close: String, // HH:MM format
    isOpen: { type: Boolean, default: true }
  }],
  images: {
    profile: String,
    cover: String,
    gallery: [String]
  },
  deliveryZones: [{
    name: String,
    coordinates: {
      type: { type: String, enum: ['Polygon', 'Point'] },
      coordinates: [[[Number]]] // For polygons: array of linear rings
    },
    maxDistance: Number, // in meters
    deliveryFee: Number,
    minOrderAmount: Number
  }],
  settings: {
    deliveryRadius: { type: Number, default: 5000 }, // in meters
    maxDeliveryTime: { type: Number, default: 60 }, // in minutes
    acceptsOrders: { type: Boolean, default: true },
    autoAcceptOrders: { type: Boolean, default: false },
    requireApproval: { type: Boolean, default: true }
  },
  ratings: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 },
    total: { type: Number, default: 0 }
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'suspended', 'rejected'],
    default: 'pending'
  },
  commissionRate: {
    type: Number,
    default: 15 // percentage
  },
  totalSales: {
    type: Number,
    default: 0
  },
  totalOrders: {
    type: Number,
    default: 0
  },
  documents: [{
    type: String,
    name: String,
    uploadedAt: { type: Date, default: Date.now }
  }],
  verification: {
    businessLicense: Boolean,
    taxId: Boolean,
    insurance: Boolean
  },
  socialMedia: {
    facebook: String,
    instagram: String,
    twitter: String
  },
  tags: [String], // for search and categorization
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
storeSchema.index({ owner: 1 });
storeSchema.index({ category: 1 });
storeSchema.index({ status: 1 });
storeSchema.index({ 'address.coordinates': '2dsphere' });
storeSchema.index({ name: 'text', description: 'text' }); // Text search
storeSchema.index({ tags: 1 });

// Virtual for store rating
storeSchema.virtual('rating').get(function() {
  return this.ratings.average;
});

// Virtual for store status
storeSchema.virtual('isApproved').get(function() {
  return this.status === 'approved';
});

storeSchema.virtual('isOpen').get(function() {
 const now = new Date();
  const day = now.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
  const time = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
  
  const businessHour = this.businessHours.find(hour => hour.day === day && hour.isOpen);
  if (!businessHour) return false;
  
  return time >= businessHour.open && time <= businessHour.close;
});

// Update timestamp before saving
storeSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Store', storeSchema);
