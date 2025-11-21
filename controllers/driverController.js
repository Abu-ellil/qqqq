const { User, Store, Product, Order, Review, Notification } = require('../models');
const { generateToken } = require('../utils/auth');
const SMSService = require('../utils/smsService');
const EmailService = require('../utils/emailService');

// Get nearby orders
const getNearbyOrders = async (req, res) => {
  try {
    const { lat, lng, radius = 5000, status = 'pending', page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    if (!req.user.address || !req.user.address.coordinates) {
      return res.status(400).json({
        success: false,
        message: 'Driver location is required'
      });
    }

    const driverCoordinates = req.user.address.coordinates;
    const coordinates = [parseFloat(lng), parseFloat(lat)];

    let query = {
      status: { $in: ['pending', 'confirmed'] },
      'deliveryAddress.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: coordinates
          },
          $maxDistance: parseInt(radius)
        }
      }
    };

    const orders = await Order.find(query)
      .populate('customer', 'firstName lastName phone profileImage')
      .populate('store', 'name category images')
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
      message: 'Failed to get nearby orders',
      error: error.message
    });
  }
};

// Bid on order
const bidOnOrder = async (req, res) => {
  try {
    const { orderId, price, estimatedTime, notes } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Order is not available for bidding'
      });
    }

    // Check if driver has already bid
    const existingBid = order.driverBids.find(
      bid => bid.driver.toString() === req.user._id.toString()
    );

    if (existingBid) {
      return res.status(400).json({
        success: false,
        message: 'You have already bid on this order'
      });
    }

    // Add bid to order
    order.driverBids.push({
      driver: req.user._id,
      price,
      estimatedTime,
      notes
    });

    await order.save();

    // Send notification to customer
    await Notification.create({
      user: order.customer,
      title: 'New Driver Bid',
      message: `A driver has bid on your order ${order.orderNumber}`,
      type: 'order_status',
      data: { orderId: order._id }
    });

    res.status(200).json({
      success: true,
      message: 'Bid placed successfully',
      bid: {
        driver: req.user._id,
        price,
        estimatedTime,
        notes
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to place bid',
      error: error.message
    });
  }
};

// Update bid price
const updateBidPrice = async (req, res) => {
  try {
    const { orderId, newPrice, newEstimatedTime, notes } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Find driver's bid
    const bidIndex = order.driverBids.findIndex(
      bid => bid.driver.toString() === req.user._id.toString()
    );

    if (bidIndex === -1) {
      return res.status(400).json({
        success: false,
        message: 'You have not bid on this order'
      });
    }

    if (order.driverBids[bidIndex].accepted) {
      return res.status(400).json({
        success: false,
        message: 'Bid already accepted, cannot update'
      });
    }

    // Update bid
    order.driverBids[bidIndex].price = newPrice;
    order.driverBids[bidIndex].estimatedTime = newEstimatedTime;
    if (notes) order.driverBids[bidIndex].notes = notes;
    order.driverBids[bidIndex].createdAt = new Date();

    await order.save();

    res.status(200).json({
      success: true,
      message: 'Bid updated successfully',
      bid: order.driverBids[bidIndex]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update bid',
      error: error.message
    });
  }
};

// Get driver's active orders
const getDriverOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    let query = { driver: req.user._id };
    if (status) {
      query.status = status;
    } else {
      query.status = { $in: ['picked_up', 'in_transit', 'delivered'] };
    }

    const orders = await Order.find(query)
      .populate('customer', 'firstName lastName phone profileImage')
      .populate('store', 'name category images')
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
      message: 'Failed to get driver orders',
      error: error.message
    });
  }
};

// Update order status
const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status, location } = req.body;

    const validStatuses = [
      'picked_up', 'in_transit', 'delivered', 'cancelled'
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

    if (order.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Update order status
    order.status = status;

    // Add location to history if provided
    if (location) {
      order.locationHistory.push({
        status,
        coordinates: location,
        driver: req.user._id
      });
    }

    // Update delivery time if delivered
    if (status === 'delivered') {
      order.actualDeliveryTime = new Date();
    }

    await order.save();

    // Send notification to customer
    await Notification.create({
      user: order.customer,
      title: 'Order Status Updated',
      message: `Your order ${order.orderNumber} status is now ${status}`,
      type: 'order_status',
      data: { orderId: order._id }
    });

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

// Get driver profile
const getDriverProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate('driverInfo.currentOrders', 'orderNumber status total');
    
    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get driver profile',
      error: error.message
    });
 }
};

// Update driver profile
const updateDriverProfile = async (req, res) => {
  try {
    const { 
      firstName, 
      lastName, 
      email, 
      phone, 
      address, 
      dateOfBirth, 
      gender,
      driverInfo 
    } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update basic fields
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (email) user.email = email;
    if (phone) user.phone = phone;
    if (address) user.address = address;
    if (dateOfBirth) user.dateOfBirth = dateOfBirth;
    if (gender) user.gender = gender;

    // Update driver-specific info
    if (driverInfo) {
      user.driverInfo = { ...user.driverInfo, ...driverInfo };
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Driver profile updated successfully',
      user: user.toObject()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Driver profile update failed',
      error: error.message
    });
  }
};

// Update driver availability
const updateAvailability = async (req, res) => {
  try {
    const { available, zones } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    user.driverInfo.available = available;
    if (zones) user.driverInfo.preferredZones = zones;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Availability updated successfully',
      driver: {
        available: user.driverInfo.available,
        zones: user.driverInfo.preferredZones
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update availability',
      error: error.message
    });
  }
};

// Get driver earnings
const getDriverEarnings = async (req, res) => {
  try {
    const { startDate, endDate, period } = req.query;

    let query = { driver: req.user._id, status: 'delivered' };

    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    } else if (period) {
      const now = new Date();
      let startDateFilter;

      switch (period) {
        case 'today':
          startDateFilter = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case 'week':
          startDateFilter = new Date(now.setDate(now.getDate() - 7));
          break;
        case 'month':
          startDateFilter = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'year':
          startDateFilter = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          startDateFilter = new Date(now.setDate(now.getDate() - 30));
      }

      query.createdAt = { $gte: startDateFilter };
    }

    const orders = await Order.find(query);
    const totalEarnings = orders.reduce((sum, order) => {
      // Calculate driver's commission (example: 15% of order total)
      return sum + (order.total * 0.15);
    }, 0);

    const completedOrders = orders.length;

    res.status(200).json({
      success: true,
      earnings: {
        totalEarnings,
        completedOrders,
        averageEarnings: completedOrders > 0 ? totalEarnings / completedOrders : 0,
        orders
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update driver profile',
      error: error.message
    });
  }
};

// Get driver analytics
const getDriverAnalytics = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    // Get recent orders
    const recentOrders = await Order.find({
      driver: req.user._id,
      status: 'delivered'
    })
    .sort({ createdAt: -1 })
    .limit(10);

    // Calculate metrics
    const totalDelivered = await Order.countDocuments({
      driver: req.user._id,
      status: 'delivered'
    });

    const totalCancelled = await Order.countDocuments({
      driver: req.user._id,
      status: 'cancelled'
    });

    const avgDeliveryTime = await Order.aggregate([
      {
        $match: {
          driver: req.user._id,
          status: 'delivered',
          deliveryTime: { $exists: true }
        }
      },
      {
        $group: {
          _id: null,
          avgTime: { $avg: '$deliveryTime.difference' }
        }
      }
    ]);

    const rating = user.driverInfo.rating.average;

    res.status(200).json({
      success: true,
      analytics: {
        totalDelivered,
        totalCancelled,
        rating,
        avgDeliveryTime: avgDeliveryTime[0]?.avgTime || 0,
        recentOrders,
        completionRate: totalDelivered > 0 ? 
          (totalDelivered / (totalDelivered + totalCancelled)) * 10 : 0
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get driver analytics',
      error: error.message
    });
  }
};

// Accept order bid (when customer accepts the driver's bid)
const acceptOrderBid = async (req, res) => {
 try {
    const { orderId } = req.params;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if driver has bid on this order
    const driverBid = order.driverBids.find(
      bid => bid.driver.toString() === req.user._id.toString()
    );

    if (!driverBid) {
      return res.status(400).json({
        success: false,
        message: 'You have not bid on this order'
      });
    }

    if (driverBid.accepted) {
      return res.status(400).json({
        success: false,
        message: 'Bid already accepted'
      });
    }

    // Mark bid as accepted
    driverBid.accepted = true;
    order.acceptedBid = {
      driver: req.user._id,
      price: driverBid.price,
      estimatedTime: driverBid.estimatedTime,
      acceptedAt: new Date()
    };
    order.driver = req.user._id;
    order.status = 'confirmed';

    await order.save();

    // Send notification to driver
    await Notification.create({
      user: req.user._id,
      title: 'Order Accepted',
      message: `Your bid on order ${order.orderNumber} has been accepted`,
      type: 'order_status',
      data: { orderId: order._id }
    });

    res.status(200).json({
      success: true,
      message: 'Order bid accepted successfully',
      order
    });
 } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to accept order bid',
      error: error.message
    });
  }
};

// Get driver's bid history
const getBidHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const orders = await Order.find({
      'driverBids.driver': req.user._id
    })
    .populate('customer', 'firstName lastName phone')
    .populate('store', 'name category')
    .skip(skip)
    .limit(parseInt(limit))
    .sort({ createdAt: -1 });

    const total = await Order.countDocuments({
      'driverBids.driver': req.user._id
    });

    // Add bid information to each order
    const ordersWithBids = orders.map(order => {
      const driverBid = order.driverBids.find(
        bid => bid.driver.toString() === req.user._id.toString()
      );
      
      return {
        ...order.toObject(),
        bidInfo: driverBid
      };
    });

    res.status(200).json({
      success: true,
      orders: ordersWithBids,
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
      message: 'Failed to get bid history',
      error: error.message
    });
  }
};

module.exports = {
  getNearbyOrders,
  bidOnOrder,
  updateBidPrice,
  getDriverOrders,
  updateOrderStatus,
  getDriverProfile,
  updateDriverProfile,
  updateAvailability,
  getDriverEarnings,
  getDriverAnalytics,
  acceptOrderBid,
  getBidHistory
};
