const { User, Store, Product, Order, Payment, Wallet } = require('../models');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const crypto = require('crypto');

// Create payment intent
const createPaymentIntent = async (req, res) => {
  try {
    const { orderId, paymentMethod, amount, currency = 'usd' } = req.body;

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

    if (order.total !== amount) {
      return res.status(400).json({
        success: false,
        message: 'Amount mismatch'
      });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency: currency,
      metadata: {
        orderId: order._id.toString(),
        userId: req.user._id.toString()
      }
    });

    res.status(200).json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create payment intent',
      error: error.message
    });
  }
};

// Process payment
const processPayment = async (req, res) => {
  try {
    const { orderId, paymentMethodId, amount, useWallet } = req.body;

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

    let walletUsed = 0;
    let walletTransactionId = null;

    // Use wallet balance if requested
    if (useWallet) {
      const wallet = await Wallet.findOne({ user: req.user._id });
      if (wallet && wallet.balance >= amount) {
        wallet.balance -= amount;
        wallet.transactions.push({
          type: 'debit',
          amount: amount,
          balanceBefore: wallet.balance + amount,
          balanceAfter: wallet.balance,
          description: `Order payment for ${order.orderNumber}`,
          reference: order._id,
          relatedTo: order._id,
          refModel: 'Order',
          status: 'completed'
        });
        await wallet.save();
        
        walletUsed = amount;
        walletTransactionId = wallet.transactions[wallet.transactions.length - 1]._id;

        // Update order payment status
        order.payment = {
          method: 'wallet',
          status: 'completed',
          amount: amount,
          paidAt: new Date()
        };
        order.status = 'confirmed';
        await order.save();

        res.status(200).json({
          success: true,
          message: 'Payment completed successfully using wallet',
          order
        });
        return;
      } else if (wallet && wallet.balance > 0) {
        // Use partial wallet payment
        walletUsed = wallet.balance;
        const remainingAmount = amount - wallet.balance;
        
        wallet.balance = 0;
        wallet.transactions.push({
          type: 'debit',
          amount: wallet.balance,
          balanceBefore: wallet.balance + walletUsed,
          balanceAfter: wallet.balance,
          description: `Partial order payment for ${order.orderNumber}`,
          reference: order._id,
          relatedTo: order._id,
          refModel: 'Order',
          status: 'completed'
        });
        await wallet.save();
      }
    }

    // Process remaining amount with Stripe
    if (remainingAmount > 0) {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(remainingAmount * 100),
        currency: 'usd',
        payment_method: paymentMethodId,
        confirm: true
      });

      if (paymentIntent.status !== 'succeeded') {
        return res.status(400).json({
          success: false,
          message: 'Payment failed'
        });
      }

      // Update order with payment info
      order.payment = {
        method: 'card',
        status: 'completed',
        transactionId: paymentIntent.id,
        amount: remainingAmount,
        paidAt: new Date()
      };
      order.status = 'confirmed';
      await order.save();

      // Create payment record
      const payment = new Payment({
        orderId: order._id,
        user: req.user._id,
        store: order.store,
        amount: remainingAmount,
        currency: 'usd',
        method: 'card',
        status: 'completed',
        gateway: 'stripe',
        gatewayTransactionId: paymentIntent.id,
        walletUsed: {
          amount: walletUsed,
          transactionId: walletTransactionId
        },
        breakdown: order
      });

      await payment.save();
    }

    res.status(200).json({
      success: true,
      message: 'Payment processed successfully',
      order
    });
 } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to process payment',
      error: error.message
    });
  }
};

// Get payment methods
const getPaymentMethods = async (req, res) => {
  try {
    // Get saved payment methods from Stripe
    const customer = await stripe.customers.list({
      email: req.user.email
    });

    if (customer.data.length > 0) {
      const paymentMethods = await stripe.paymentMethods.list({
        customer: customer.data[0].id,
        type: 'card'
      });

      res.status(200).json({
        success: true,
        paymentMethods: paymentMethods.data
      });
    } else {
      res.status(200).json({
        success: true,
        paymentMethods: []
      });
    }
 } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get payment methods',
      error: error.message
    });
  }
};

// Add payment method
const addPaymentMethod = async (req, res) => {
  try {
    const { paymentMethodId } = req.body;

    // Create or get customer in Stripe
    let customer = await stripe.customers.list({
      email: req.user.email
    });

    if (customer.data.length === 0) {
      customer = await stripe.customers.create({
        email: req.user.email,
        name: req.user.firstName + ' ' + req.user.lastName
      });
    } else {
      customer = customer.data[0];
    }

    // Attach payment method to customer
    await stripe.paymentMethods.attach(paymentMethodId, {
      customer: customer.id
    });

    res.status(200).json({
      success: true,
      message: 'Payment method added successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to add payment method',
      error: error.message
    });
  }
};

// Get wallet balance
const getWalletBalance = async (req, res) => {
  try {
    const wallet = await Wallet.findOne({ user: req.user._id });

    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: 'Wallet not found'
      });
    }

    res.status(200).json({
      success: true,
      balance: wallet.balance,
      currency: wallet.currency,
      transactions: wallet.transactions.slice(-10) // Last 10 transactions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get wallet balance',
      error: error.message
    });
  }
};

// Add funds to wallet
const addFundsToWallet = async (req, res) => {
  try {
    const { amount, paymentMethodId } = req.body;

    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Amount must be greater than 0'
      });
    }

    // Process payment
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'usd',
      payment_method: paymentMethodId,
      confirm: true
    });

    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({
        success: false,
        message: 'Payment failed'
      });
    }

    // Update wallet
    let wallet = await Wallet.findOne({ user: req.user._id });
    if (!wallet) {
      wallet = new Wallet({ user: req.user._id });
    }

    wallet.balance += amount;
    wallet.transactions.push({
      type: 'credit',
      amount: amount,
      balanceBefore: wallet.balance - amount,
      balanceAfter: wallet.balance,
      description: 'Add funds to wallet',
      reference: paymentIntent.id,
      status: 'completed',
      metadata: {
        paymentMethod: 'card',
        gateway: 'stripe',
        transactionId: paymentIntent.id
      }
    });

    await wallet.save();

    res.status(200).json({
      success: true,
      message: 'Funds added successfully',
      balance: wallet.balance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to add funds to wallet',
      error: error.message
    });
  }
};

// Process refund
const processRefund = async (req, res) => {
  try {
    const { orderId, reason } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if order can be refunded
    if (!['delivered', 'cancelled'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: 'Order cannot be refunded'
      });
    }

    // Process refund based on payment method
    if (order.payment.method === 'wallet') {
      // Refund to wallet
      const wallet = await Wallet.findOne({ user: order.customer });
      if (wallet) {
        wallet.balance += order.total;
        wallet.transactions.push({
          type: 'credit',
          amount: order.total,
          balanceBefore: wallet.balance - order.total,
          balanceAfter: wallet.balance,
          description: `Refund for order ${order.orderNumber}`,
          reference: order._id,
          relatedTo: order._id,
          refModel: 'Order',
          status: 'completed'
        });
        await wallet.save();
      }
    } else if (order.payment.gatewayTransactionId) {
      // Process Stripe refund
      await stripe.refunds.create({
        payment_intent: order.payment.gatewayTransactionId,
        amount: Math.round(order.total * 100)
      });
    }

    // Update order
    order.payment.status = 'refunded';
    order.status = 'refunded';
    order.refund = {
      isRefunded: true,
      refundedAmount: order.total,
      refundedAt: new Date(),
      refundReason: reason
    };

    await order.save();

    res.status(200).json({
      success: true,
      message: 'Refund processed successfully',
      order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to process refund',
      error: error.message
    });
  }
};

// Get transaction history
const getTransactionHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10, type } = req.query;
    const skip = (page - 1) * limit;

    let query = { user: req.user._id };
    if (type) {
      query['transactions.type'] = type;
    }

    const wallet = await Wallet.findOne(query)
      .select('transactions')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ 'transactions.createdAt': -1 });

    const total = await Wallet.countDocuments(query);

    res.status(200).json({
      success: true,
      transactions: wallet ? wallet.transactions : [],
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
      message: 'Failed to get transaction history',
      error: error.message
    });
  }
};

module.exports = {
  createPaymentIntent,
 processPayment,
  getPaymentMethods,
  addPaymentMethod,
  getWalletBalance,
  addFundsToWallet,
 processRefund,
  getTransactionHistory
};
