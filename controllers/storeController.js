const { User, Store, Product, Order, Review, Notification } = require('../models');
const { generateToken } = require('../utils/auth');
const SMSService = require('../utils/smsService');
const EmailService = require('../utils/emailService');

// Create store
const createStore = async (req, res) => {
  try {
    const { name, description, category, address, contact, businessHours, images } = req.body;

    // Check if user already has a store
    const existingStore = await Store.findOne({ owner: req.user._id });
    if (existingStore) {
      return res.status(400).json({
        success: false,
        message: 'You already have a store'
      });
    }

    const store = new Store({
      name,
      description,
      category,
      address,
      contact,
      businessHours,
      images,
      owner: req.user._id
    });

    await store.save();

    // Update user with store reference
    await User.findByIdAndUpdate(req.user._id, {
      'storeInfo.storeId': store._id
    });

    res.status(201).json({
      success: true,
      message: 'Store created successfully',
      store
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create store',
      error: error.message
    });
  }
};

// Get store profile
const getStoreProfile = async (req, res) => {
  try {
    const store = await Store.findById(req.params.id)
      .populate('owner', 'firstName lastName phone email profileImage')
      .populate('products');

    if (!store) {
      return res.status(404).json({
        success: false,
        message: 'Store not found'
      });
    }

    res.status(200).json({
      success: true,
      store
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get store profile',
      error: error.message
    });
  }
};

// Update store
const updateStore = async (req, res) => {
  try {
    const { name, description, category, address, contact, businessHours, images, settings } = req.body;

    const store = await Store.findById(req.params.id);
    if (!store) {
      return res.status(404).json({
        success: false,
        message: 'Store not found'
      });
    }

    if (store.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Update fields
    if (name) store.name = name;
    if (description) store.description = description;
    if (category) store.category = category;
    if (address) store.address = address;
    if (contact) store.contact = contact;
    if (businessHours) store.businessHours = businessHours;
    if (images) store.images = images;
    if (settings) store.settings = { ...store.settings, ...settings };

    await store.save();

    res.status(200).json({
      success: true,
      message: 'Store updated successfully',
      store
    });
 } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update store',
      error: error.message
    });
  }
};

// Get my store
const getMyStore = async (req, res) => {
  try {
    const store = await Store.findOne({ owner: req.user._id })
      .populate('owner', 'firstName lastName phone email profileImage')
      .populate('products');

    if (!store) {
      return res.status(404).json({
        success: false,
        message: 'Store not found'
      });
    }

    res.status(200).json({
      success: true,
      store
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get store',
      error: error.message
    });
  }
};

// Add product
const addProduct = async (req, res) => {
  try {
    const { name, description, category, price, salePrice, unit, unitSize, inStock, stockQuantity, images, specifications, nutritionalInfo } = req.body;

    const store = await Store.findById(req.params.storeId);
    if (!store) {
      return res.status(404).json({
        success: false,
        message: 'Store not found'
      });
    }

    if (store.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const product = new Product({
      name,
      description,
      category,
      price,
      salePrice,
      unit,
      unitSize,
      inStock,
      stockQuantity,
      images,
      specifications,
      nutritionalInfo,
      store: store._id
    });

    await product.save();

    // Add product to store
    store.products.push(product._id);
    await store.save();

    res.status(201).json({
      success: true,
      message: 'Product added successfully',
      product
    });
 } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to add product',
      error: error.message
    });
  }
};

// Update product
const updateProduct = async (req, res) => {
  try {
    const { name, description, category, price, salePrice, unit, unitSize, inStock, stockQuantity, images, specifications, nutritionalInfo } = req.body;

    const product = await Product.findById(req.params.productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const store = await Store.findById(product.store);
    if (!store || store.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Update fields
    if (name) product.name = name;
    if (description) product.description = description;
    if (category) product.category = category;
    if (price) product.price = price;
    if (salePrice) product.salePrice = salePrice;
    if (unit) product.unit = unit;
    if (unitSize) product.unitSize = unitSize;
    if (inStock !== undefined) product.inStock = inStock;
    if (stockQuantity !== undefined) product.stockQuantity = stockQuantity;
    if (images) product.images = images;
    if (specifications) product.specifications = { ...product.specifications, ...specifications };
    if (nutritionalInfo) product.nutritionalInfo = { ...product.nutritionalInfo, ...nutritionalInfo };

    await product.save();

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update product',
      error: error.message
    });
  }
};

// Delete product
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const store = await Store.findById(product.store);
    if (!store || store.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await Product.findByIdAndDelete(req.params.productId);

    // Remove product from store
    await Store.findByIdAndUpdate(product.store, {
      $pull: { products: req.params.productId }
    });

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete product',
      error: error.message
    });
  }
};

// Get store products
const getStoreProducts = async (req, res) => {
  try {
    const { category, inStock, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    let query = { store: req.params.storeId };
    if (category) query.category = category;
    if (inStock !== undefined) query.inStock = inStock === 'true';

    const products = await Product.find(query)
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Product.countDocuments(query);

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
      message: 'Failed to get store products',
      error: error.message
    });
  }
};

// Update product stock
const updateProductStock = async (req, res) => {
  try {
    const { quantity, inStock } = req.body;

    const product = await Product.findById(req.params.productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const store = await Store.findById(product.store);
    if (!store || store.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    if (quantity !== undefined) {
      product.stockQuantity = quantity;
    }
    if (inStock !== undefined) {
      product.inStock = inStock;
    }

    await product.save();

    res.status(200).json({
      success: true,
      message: 'Product stock updated successfully',
      product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update product stock',
      error: error.message
    });
  }
};

// Get store orders
const getStoreOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    let query = { store: req.params.storeId };
    if (status) {
      query.status = status;
    }

    const orders = await Order.find(query)
      .populate('customer', 'firstName lastName phone profileImage')
      .populate('driver', 'firstName lastName phone profileImage')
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
      message: 'Failed to get store orders',
      error: error.message
    });
  }
};

// Update order status (store side)
const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    const validStatuses = [
      'confirmed', 'preparing', 'ready_for_pickup', 'picked_up', 'delivered', 'cancelled'
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.store.toString() !== req.params.storeId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Validate status transition
    const validTransitions = {
      'pending': ['confirmed', 'cancelled'],
      'confirmed': ['preparing', 'cancelled'],
      'preparing': ['ready_for_pickup', 'cancelled'],
      'ready_for_pickup': ['picked_up'],
      'picked_up': ['delivered'],
      'delivered': [],
      'cancelled': []
    };

    if (!validTransitions[order.status]?.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot transition from ${order.status} to ${status}`
      });
    }

    order.status = status;

    // Send notification to customer and driver
    await Notification.create({
      user: order.customer,
      title: 'Order Status Updated',
      message: `Your order ${order.orderNumber} status is now ${status}`,
      type: 'order_status',
      data: { orderId: order._id }
    });

    if (order.driver) {
      await Notification.create({
        user: order.driver,
        title: 'Order Status Updated',
        message: `Order ${order.orderNumber} status is now ${status}`,
        type: 'order_status',
        data: { orderId: order._id }
      });
    }

    await order.save();

    res.status(200).json({
      success: true,
      message: 'Order status updated successfully',
      order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update order status',
      error: error.message
    });
  }
};

// Get store analytics
const getStoreAnalytics = async (req, res) => {
  try {
    const store = await Store.findById(req.params.storeId);

    // Get recent orders
    const recentOrders = await Order.find({
      store: req.params.storeId,
      status: 'delivered'
    })
    .sort({ createdAt: -1 })
    .limit(10);

    // Calculate metrics
    const totalOrders = await Order.countDocuments({
      store: req.params.storeId
    });

    const completedOrders = await Order.countDocuments({
      store: req.params.storeId,
      status: 'delivered'
    });

    const cancelledOrders = await Order.countDocuments({
      store: req.params.storeId,
      status: 'cancelled'
    });

    const totalRevenue = await Order.aggregate([
      {
        $match: {
          store: req.params.storeId,
          status: 'delivered'
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$total' }
        }
      }
    ]);

    const rating = store.ratings.average;

    // Get top selling products
    const topProducts = await Product.find({
      store: req.params.storeId
    })
    .sort({ totalOrders: -1 })
    .limit(5);

    res.status(200).json({
      success: true,
      analytics: {
        totalOrders,
        completedOrders,
        cancelledOrders,
        totalRevenue: totalRevenue[0]?.total || 0,
        rating,
        topProducts,
        recentOrders,
        completionRate: totalOrders > 0 ? 
          (completedOrders / totalOrders) * 10 : 0
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get store analytics',
      error: error.message
    });
  }
};

// Get store reviews
const getStoreReviews = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const reviews = await Review.find({
      target: req.params.storeId,
      targetModel: 'Store'
    })
      .populate('user', 'firstName lastName profileImage')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Review.countDocuments({
      target: req.params.storeId,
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

// Update store business hours
const updateBusinessHours = async (req, res) => {
  try {
    const { businessHours } = req.body;

    const store = await Store.findById(req.params.storeId);
    if (!store) {
      return res.status(404).json({
        success: false,
        message: 'Store not found'
      });
    }

    if (store.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    store.businessHours = businessHours;
    await store.save();

    res.status(200).json({
      success: true,
      message: 'Business hours updated successfully',
      store
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update business hours',
      error: error.message
    });
  }
};

// Update store delivery zones
const updateDeliveryZones = async (req, res) => {
  try {
    const { deliveryZones } = req.body;

    const store = await Store.findById(req.params.storeId);
    if (!store) {
      return res.status(404).json({
        success: false,
        message: 'Store not found'
      });
    }

    if (store.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    store.deliveryZones = deliveryZones;
    await store.save();

    res.status(200).json({
      success: true,
      message: 'Delivery zones updated successfully',
      store
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update delivery zones',
      error: error.message
    });
  }
};

// Get store nearby customers
const getNearbyCustomers = async (req, res) => {
  try {
    const store = await Store.findById(req.params.storeId);
    if (!store || !store.address.coordinates) {
      return res.status(404).json({
        success: false,
        message: 'Store not found or no location set'
      });
    }

    const { radius = 5000, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const coordinates = [store.address.coordinates.lng, store.address.coordinates.lat];

    const customers = await User.find({
      role: 'customer',
      'address.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: coordinates
          },
          $maxDistance: parseInt(radius)
        }
      }
    })
    .skip(skip)
    .limit(parseInt(limit))
    .select('firstName lastName profileImage address');

    const total = await User.countDocuments({
      role: 'customer',
      'address.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: coordinates
          },
          $maxDistance: parseInt(radius)
        }
      }
    });

    res.status(200).json({
      success: true,
      customers,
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
      message: 'Failed to get nearby customers',
      error: error.message
    });
  }
};

module.exports = {
  createStore,
  getStoreProfile,
  updateStore,
  getMyStore,
  addProduct,
  updateProduct,
 deleteProduct,
  getStoreProducts,
  updateProductStock,
  getStoreOrders,
  updateOrderStatus,
  getStoreAnalytics,
  getStoreReviews,
  updateBusinessHours,
  updateDeliveryZones,
  getNearbyCustomers
};
