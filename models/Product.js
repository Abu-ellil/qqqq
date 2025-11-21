const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    maxlength: 500
  },
  store: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: [
      'fruits_vegetables', 'dairy', 'meat_fish', 'bakery', 'beverages',
      'snacks', 'frozen', 'canned_goods', 'personal_care', 'household',
      'baby_items', 'pet_supplies', 'pharmacy', 'organic', 'gluten_free',
      'vegetarian', 'vegan', 'other'
    ]
  },
  subcategory: String,
  brand: String,
 images: [String],
  price: {
    type: Number,
    required: true,
    min: 0
  },
  salePrice: {
    type: Number,
    min: 0
  },
  discountPercentage: {
    type: Number,
    min: 0,
    max: 100
  },
  unit: {
    type: String,
    enum: ['kg', 'g', 'lb', 'oz', 'piece', 'pack', 'bottle', 'can', 'other'],
    default: 'piece'
  },
 unitSize: {
    type: Number,
    default: 1
  },
  inStock: {
    type: Boolean,
    default: true
  },
  stockQuantity: {
    type: Number,
    default: 0,
    min: 0
  },
  minStock: {
    type: Number,
    default: 0
  },
  maxOrderQuantity: {
    type: Number,
    default: 999
  },
  weight: {
    value: Number,
    unit: { type: String, enum: ['g', 'kg', 'oz', 'lb'] }
  },
  dimensions: {
    length: Number,
    width: Number,
    height: Number,
    unit: { type: String, enum: ['cm', 'mm', 'in', 'ft'] }
  },
  nutritionalInfo: {
    calories: Number,
    protein: Number,
    carbs: Number,
    fat: Number,
    fiber: Number,
    sugar: Number
  },
  ingredients: [String],
  allergens: [String],
  expiryDate: Date,
  tags: [String],
  ratings: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 },
    total: { type: Number, default: 0 }
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  isPopular: {
    type: Boolean,
    default: false
 },
  isTrending: {
    type: Boolean,
    default: false
  },
  seasonal: {
    isSeasonal: { type: Boolean, default: false },
    startDate: Date,
    endDate: Date
  },
  specifications: {
    color: String,
    size: String,
    material: String,
    model: String,
    features: [String]
  },
  supplierInfo: {
    supplierName: String,
    supplierContact: String,
    batchNumber: String,
    manufacturingDate: Date
  },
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
productSchema.index({ store: 1 });
productSchema.index({ category: 1 });
productSchema.index({ inStock: 1 });
productSchema.index({ price: 1 });
productSchema.index({ name: 'text', description: 'text', brand: 'text' }); // Text search
productSchema.index({ tags: 1 });
productSchema.index({ isFeatured: 1 });
productSchema.index({ isPopular: 1 });
productSchema.index({ 'address.coordinates': '2dsphere' });

// Virtual for current price (considering sale price)
productSchema.virtual('currentPrice').get(function() {
 return this.salePrice || this.price;
});

// Virtual for discount percentage
productSchema.virtual('actualDiscount').get(function() {
  if (this.salePrice && this.price > 0) {
    return ((this.price - this.salePrice) / this.price) * 100;
  }
  return 0;
});

// Virtual for stock status
productSchema.virtual('stockStatus').get(function() {
  if (this.stockQuantity <= 0) return 'out_of_stock';
  if (this.stockQuantity <= this.minStock) return 'low_stock';
  return 'in_stock';
});

// Update timestamp before saving
productSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Product', productSchema);
