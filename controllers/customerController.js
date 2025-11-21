const { User, Store, Product, Order, Review, Favorite, Notification } = require('../models');
const { generateToken } = require('../utils/auth');
const SMSService = require('../utils/smsService');
const EmailService = require('../utils/emailService');

// Get nearby stores
const getNearbyStores = async (req, res) => {
  try {
    const { lat, lng, radius = 5000, category, page = 1, limit = 20 } = req.query;
    
    const coordinates = [parseFloat(lng), parseFloat(lat)];
    const skip = (page - 1) * limit;

    let query = {
      status: 'approved',
      'address.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: coordinates
          },
          $maxDistance: parseInt(radius)
        }
      }
    };

    if (category) {
      query.category = category;
    }

    const stores = await Store.find(query)
      .populate('owner', 'firstName lastName profileImage')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Store.countDocuments(query);

    res.status(200).json({
      success: true,
      stores,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get customer profile',
      error: error.message
    });
  }
};

// Search products
const searchProducts = async (req, res) => {
  try {
    const { query, category, minPrice, maxPrice, storeId, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    let searchQuery = {
      inStock: true,
      store: storeId || { $exists: true }
    };

    if (query) {
      searchQuery.$text = { $search: query };
    }

    if (category) {
      searchQuery.category = category;
    }

    if (minPrice || maxPrice) {
      searchQuery.price = {};
      if (minPrice) searchQuery.price.$gte = parseFloat(minPrice);
      if (maxPrice) searchQuery.price.$lte = parseFloat(maxPrice);
    }

    const products = await Product.find(searchQuery)
      .populate('store', 'name category images')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Product.countDocuments(searchQuery);

    res.status(200).json({
      success: true,
      products,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to search products',
      error: error.message
    });
 }
};

// Create order
const createOrder = async (req, res) => {
  try {
    const { items, deliveryAddress, specialInstructions, priority, scheduledAt } = req.body;

    // Validate items exist and are in stock
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product || !product.inStock || product.stockQuantity < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Product ${product?.name || 'Unknown'} is out of stock or insufficient quantity`
        });
      }
    }

    // Calculate totals
    let subtotal = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await Product.findById(item.product);
      const itemTotal = product.currentPrice * item.quantity;
      subtotal += itemTotal;

      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.currentPrice,
        quantity: item.quantity,
        total: itemTotal,
        notes: item.notes
      });
    }

    // Calculate delivery fee and other charges
    const store = await Store.findById(items[0].storeId || orderItems[0].product.store);
    const deliveryFee = store.settings.deliveryRadius || 5; // Default delivery fee
    const tax = subtotal * 0.1; // 10% tax
    const total = subtotal + deliveryFee + tax;

    // Create order
    const order = new Order({
      orderNumber: `ORD${Date.now()}`,
      customer: req.user._id,
      store: store._id,
      items: orderItems,
      subtotal,
      tax,
      deliveryFee,
      total,
      deliveryAddress,
      specialInstructions,
      priority: priority || 'normal',
      isScheduled: !!scheduledAt,
      scheduledAt: scheduledAt || undefined
    });

    await order.save();

    // Update product stock
    for (const item of items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stockQuantity: -item.quantity }
      });
    }

    // Send notifications
    await Notification.create({
      user: req.user._id,
      title: 'Order Created',
      message: `Your order ${order.orderNumber} has been created successfully`,
      type: 'order_status',
      data: { orderId: order._id }
    });

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create order',
      error: error.message
    });
  }
};

// Get customer orders
const getCustomerOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    let query = { customer: req.user._id };
    if (status) {
      query.status = status;
    }

    const orders = await Order.find(query)
      .populate('store', 'name category images')
      .populate('driver', 'firstName lastName profileImage')
      .populate('items.product', 'name images price')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Order.countDocuments(query);

    res.status(200).json({
      success: true,
      orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get orders',
      error: error.message
    });
  }
};

// Get order details
const getOrderDetails = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('store', 'name category images contact')
      .populate('driver', 'firstName lastName profileImage phone')
      .populate('customer', 'firstName lastName phone')
      .populate('items.product', 'name images price');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.status(200).json({
      success: true,
      order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get order details',
      error: error.message
    });
  }
};

// Add to favorites
const addToFavorites = async (req, res) => {
  try {
    const { targetId, targetModel } = req.body;

    const existingFavorite = await Favorite.findOne({
      user: req.user._id,
      target: targetId,
      targetModel
    });

    if (existingFavorite) {
      return res.status(400).json({
        success: false,
        message: 'Already in favorites'
      });
    }

    const favorite = new Favorite({
      user: req.user._id,
      target: targetId,
      targetModel
    });

    await favorite.save();

    res.status(200).json({
      success: true,
      message: 'Added to favorites',
      favorite
    });
 } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to add to favorites',
      error: error.message
    });
  }
};

// Remove from favorites
const removeFromFavorites = async (req, res) => {
  try {
    const { targetId, targetModel } = req.body;

    const result = await Favorite.deleteOne({
      user: req.user._id,
      target: targetId,
      targetModel
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Favorite not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Removed from favorites'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to remove from favorites',
      error: error.message
    });
  }
};

// Get favorites
const getFavorites = async (req, res) => {
  try {
    const { targetModel } = req.query;

    let query = { user: req.user._id };
    if (targetModel) {
      query.targetModel = targetModel;
    }

    const favorites = await Favorite.find(query)
      .populate({
        path: 'target',
        populate: [
          { path: 'owner', select: 'firstName lastName profileImage' },
          { path: 'store', select: 'name category images' }
        ]
      });

    res.status(200).json({
      success: true,
      favorites
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get favorites',
      error: error.message
    });
  }
};

// Add review
const addReview = async (req, res) => {
  try {
    const { target, targetModel, rating, title, comment, images } = req.body;

    // Check if user has already reviewed this target
    const existingReview = await Review.findOne({
      user: req.user._id,
      target,
      targetModel
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this item'
      });
    }

    const review = new Review({
      user: req.user._id,
      target,
      targetModel,
      rating,
      title,
      comment,
      images
    });

    await review.save();

    // Update ratings on target
    if (targetModel === 'Store') {
      const store = await Store.findById(target);
      if (store) {
        const reviews = await Review.find({ target, targetModel: 'Store' });
        const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
        store.ratings.average = avgRating;
        store.ratings.count = reviews.length;
        store.ratings.total = reviews.reduce((sum, r) => sum + r.rating, 0);
        await store.save();
      }
    }

    res.status(201).json({
      success: true,
      message: 'Review added successfully',
      review
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to add review',
      error: error.message
    });
  }
};

// Get store reviews
const getStoreReviews = async (req, res) => {
  try {
    const { storeId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const reviews = await Review.find({
      target: storeId,
      targetModel: 'Store'
    })
      .populate('user', 'firstName lastName profileImage')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Review.countDocuments({
      target: storeId,
      targetModel: 'Store'
    });

    res.status(200).json({
      success: true,
      reviews,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get store reviews',
      error: error.message
    });
  }
};

// Get driver reviews
const getDriverReviews = async (req, res) => {
  try {
    const { driverId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const reviews = await Review.find({
      target: driverId,
      targetModel: 'User'
    })
      .populate('user', 'firstName lastName profileImage')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Review.countDocuments({
      target: driverId,
      targetModel: 'User'
    });

    res.status(200).json({
      success: true,
      reviews,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get driver reviews',
      error: error.message
    });
  }
};

// Cancel order
const cancelOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { reason } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    if (['delivered', 'cancelled', 'refunded'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel order that is already delivered, cancelled, or refunded'
      });
    }

    order.status = 'cancelled';
    order.cancellation = {
      reason,
      cancelledBy: 'customer',
      cancelledAt: new Date()
    };

    await order.save();

    // Update product stock if order was not prepared
    if (!['preparing', 'ready_for_pickup', 'picked_up', 'in_transit'].includes(order.status)) {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stockQuantity: item.quantity }
        });
      }
    }

    res.status(20).json({
      success: true,
      message: 'Order cancelled successfully',
      order
    });
 } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to cancel order',
      error: error.message
    });
  }
};

// Get customer profile
const getCustomerProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    
    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get profile',
      error: error.message
    });
  }
};

// Update customer profile
const updateCustomerProfile = async (req, res) => {
  try {
    const { firstName, lastName, email, phone, address, dateOfBirth, gender, preferences } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update fields
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (email) user.email = email;
    if (phone) user.phone = phone;
    if (address) user.address = address;
    if (dateOfBirth) user.dateOfBirth = dateOfBirth;
    if (gender) user.gender = gender;
    if (preferences) user.preferences = { ...user.preferences, ...preferences };

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: user.toObject()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Profile update failed',
      error: error.message
    });
  }
};

module.exports = {
  getNearbyStores,
  searchProducts,
  createOrder,
  getCustomerOrders,
  getOrderDetails,
  addToFavorites,
  removeFromFavorites,
  getFavorites,
  addReview,
  getStoreReviews,
  getDriverReviews,
  cancelOrder,
  getCustomerProfile,
  updateCustomerProfile
};
