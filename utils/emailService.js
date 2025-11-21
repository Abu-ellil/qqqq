const nodemailer = require('nodemailer');
require('dotenv').config();

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransporter({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }

  async sendVerificationEmail(email, otp) {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Phone Number Verification',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Phone Number Verification</h2>
          <p>Your verification code is: <strong>${otp}</strong></p>
          <p>This code is valid for 5 minutes.</p>
          <p>If you didn't request this, please ignore this email.</p>
        </div>
      `
    };

    try {
      const result = await this.transporter.sendMail(mailOptions);
      return {
        success: true,
        messageId: result.messageId
      };
    } catch (error) {
      console.error('Email Error:', error);
      return {
        success: false,
        error: error.message
      };
    }
 }

  async sendOrderConfirmation(email, order, user) {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: `Order Confirmation - ${order.orderNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Order Confirmation</h2>
          <p>Dear ${user.firstName},</p>
          <p>Thank you for your order! Here are the details:</p>
          <p><strong>Order Number:</strong> ${order.orderNumber}</p>
          <p><strong>Total Amount:</strong> $${order.total.toFixed(2)}</p>
          <p><strong>Status:</strong> ${order.status}</p>
          <p>You can track your order using the Tawseela app.</p>
        </div>
      `
    };

    try {
      const result = await this.transporter.sendMail(mailOptions);
      return {
        success: true,
        messageId: result.messageId
      };
    } catch (error) {
      console.error('Email Error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async sendDeliveryNotification(email, order, driver) {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: `Order Update - ${order.orderNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Order Update</h2>
          <p>Dear Customer,</p>
          <p>Your order ${order.orderNumber} is being delivered by ${driver.firstName} ${driver.lastName}.</p>
          <p><strong>Current Status:</strong> ${order.status}</p>
          <p>Estimated delivery time: ${order.estimatedDeliveryTime}</p>
          <p>Track your order in the app for real-time updates.</p>
        </div>
      `
    };

    try {
      const result = await this.transporter.sendMail(mailOptions);
      return {
        success: true,
        messageId: result.messageId
      };
    } catch (error) {
      console.error('Email Error:', error);
      return {
        success: false,
        error: error.message
      };
    }
 }

  async sendAdminNotification(email, subject, message) {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Admin Notification</h2>
          <p>${message}</p>
        </div>
      `
    };

    try {
      const result = await this.transporter.sendMail(mailOptions);
      return {
        success: true,
        messageId: result.messageId
      };
    } catch (error) {
      console.error('Email Error:', error);
      return {
        success: false,
        error: error.message
      };
    }
 }

  async sendStoreApprovalNotification(email, storeName, status) {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: `Store Approval Status - ${storeName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Store Approval Status</h2>
          <p>Your store "${storeName}" has been ${status}.</p>
          <p>You can now start receiving orders and managing your store.</p>
        </div>
      `
    };

    try {
      const result = await this.transporter.sendMail(mailOptions);
      return {
        success: true,
        messageId: result.messageId
      };
    } catch (error) {
      console.error('Email Error:', error);
      return {
        success: false,
        error: error.message
      };
    }
 }
}

module.exports = new EmailService();
