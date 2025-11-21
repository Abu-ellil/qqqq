const twilio = require('twilio');
require('dotenv').config();

class SMSService {
  constructor() {
    this.client = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
    this.fromNumber = process.env.TWILIO_PHONE_NUMBER;
  }

  async sendOTP(phoneNumber, otp) {
    try {
      const message = await this.client.messages.create({
        body: `Your verification code is: ${otp}. Valid for 5 minutes.`,
        from: this.fromNumber,
        to: phoneNumber
      });

      return {
        success: true,
        sid: message.sid,
        message: 'OTP sent successfully'
      };
    } catch (error) {
      console.error('SMS Error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async sendOrderNotification(phoneNumber, message) {
    try {
      const result = await this.client.messages.create({
        body: message,
        from: this.fromNumber,
        to: phoneNumber
      });

      return {
        success: true,
        sid: result.sid
      };
    } catch (error) {
      console.error('SMS Error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

 async sendDeliveryUpdate(phoneNumber, message) {
    try {
      const result = await this.client.messages.create({
        body: message,
        from: this.fromNumber,
        to: phoneNumber
      });

      return {
        success: true,
        sid: result.sid
      };
    } catch (error) {
      console.error('SMS Error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new SMSService();
