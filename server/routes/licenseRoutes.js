import express from 'express';
import { generateLicense } from '../services/cpanelService.js';
import { sendLicenseEmail } from '../services/emailService.js';
import Order from '../models/Order.js';
import License from '../models/License.js';

const router = express.Router();

// POST /api/license/test - Simple test endpoint for Postman
// This endpoint allows direct testing without requiring an order
router.post('/test', async (req, res) => {
  try {
    const { product, ipAddress } = req.body;

    // Validate required fields
    if (!product) {
      return res.status(400).json({
        success: false,
        message: 'Product is required (e.g., "admin", "pro", "plus", or "premier")'
      });
    }

    if (!ipAddress) {
      return res.status(400).json({
        success: false,
        message: 'IP address is required (e.g., "192.168.1.1")'
      });
    }

    // Validate product type
    const validProducts = ['admin', 'pro', 'plus', 'premier'];
    if (!validProducts.includes(product)) {
      return res.status(400).json({
        success: false,
        message: `Product must be one of: ${validProducts.join(', ')}`
      });
    }

    // Generate a test orderId for this test endpoint
    const testOrderId = `test-${Date.now()}`;

    console.log('🧪 Test license generation request:');
    console.log(`   Product: ${product}`);
    console.log(`   IP Address: ${ipAddress}`);

    // Generate license
    const result = await generateLicense(product, testOrderId, ipAddress);

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to generate license',
        error: result.error || 'Unknown error'
      });
    }

    res.json({
      success: true,
      licenseKey: result.licenseKey,
      product: product,
      ipAddress: ipAddress,
      isMock: result.isMock || false,
      message: result.isMock 
        ? 'Mock license generated (cPanel API not configured or failed)' 
        : 'License generated successfully from cPanel API',
      license: result.license ? {
        id: result.license._id,
        status: result.license.status,
        createdAt: result.license.createdAt
      } : null
    });
  } catch (error) {
    console.error('Test license generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating license',
      error: error.message,
      details: error.stack
    });
  }
});

// POST /api/license/generate
router.post('/generate', async (req, res) => {
  try {
    const { product, orderId, userEmail } = req.body;

    if (!product || !orderId) {
      return res.status(400).json({
        success: false,
        message: 'Product and orderId are required'
      });
    }

    // Verify order exists
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if license already generated
    if (order.licenseKey) {
      return res.json({
        success: true,
        licenseKey: order.licenseKey,
        message: 'License already generated for this order'
      });
    }

    // Get IP address from order (required for license generation)
    const ipAddress = order.ipAddress;
    if (!ipAddress) {
      return res.status(400).json({
        success: false,
        message: 'IP address is required. This order does not have an IP address associated with it.'
      });
    }

    // Generate license with IP address
    const result = await generateLicense(product, orderId, ipAddress);

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to generate license'
      });
    }

    // Update order with license key
    order.licenseKey = result.licenseKey;
    await order.save();

    res.json({
      success: true,
      licenseKey: result.licenseKey,
      isMock: result.isMock || false,
      message: result.isMock 
        ? 'Mock license generated (cPanel API not configured)' 
        : 'License generated successfully'
    });
  } catch (error) {
    console.error('License generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating license',
      error: error.message
    });
  }
});

// GET /api/license/verify
// Verify if a license is valid for a specific IP address
router.get('/verify', async (req, res) => {
  try {
    const { licenseKey, ipAddress } = req.query;

    if (!licenseKey) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: 'License key is required'
      });
    }

    if (!ipAddress) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: 'IP address is required for verification'
      });
    }

    // Validate IP address format
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    if (!ipRegex.test(ipAddress.trim())) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: 'Invalid IP address format'
      });
    }

    // Find license by key
    const license = await License.findOne({ licenseKey: licenseKey.trim() });

    if (!license) {
      return res.json({
        success: true,
        valid: false,
        message: 'License key not found'
      });
    }

    // Check if license is active
    if (license.status !== 'active') {
      return res.json({
        success: true,
        valid: false,
        message: `License is ${license.status}`,
        status: license.status
      });
    }

    // Check if IP address matches
    const licenseIP = license.ipAddress.trim();
    const requestedIP = ipAddress.trim();

    if (licenseIP !== requestedIP) {
      return res.json({
        success: true,
        valid: false,
        message: 'License is not valid for this IP address',
        licenseIP: licenseIP,
        requestedIP: requestedIP
      });
    }

    // License is valid
    return res.json({
      success: true,
      valid: true,
      message: 'License is valid for this IP address',
      product: license.product,
      status: license.status,
      ipAddress: licenseIP
    });
  } catch (error) {
    console.error('License verification error:', error);
    res.status(500).json({
      success: false,
      valid: false,
      message: 'Error verifying license',
      error: error.message
    });
  }
});

// GET /api/license/:licenseKey
// Get license details (including IP binding)
router.get('/:licenseKey', async (req, res) => {
  try {
    const { licenseKey } = req.params;

    const license = await License.findOne({ licenseKey: licenseKey.trim() })
      .populate('orderId', 'userEmail amount paymentStatus date');

    if (!license) {
      return res.status(404).json({
        success: false,
        message: 'License not found'
      });
    }

    res.json({
      success: true,
      license: {
        licenseKey: license.licenseKey,
        product: license.product,
        status: license.status,
        ipAddress: license.ipAddress,
        createdAt: license.createdAt,
        order: license.orderId
      }
    });
  } catch (error) {
    console.error('License retrieval error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving license',
      error: error.message
    });
  }
});

// GET /api/license/email/check
// Check email service configuration
router.get('/email/check', (req, res) => {
  const emailConfigured = !!(process.env.EMAIL_USER && process.env.EMAIL_PASS);
  const emailHost = process.env.EMAIL_HOST || 'smtp.office365.com';
  const emailPort = process.env.EMAIL_PORT || '587';
  const emailUser = process.env.EMAIL_USER;

  res.json({
    success: true,
    emailConfigured,
    emailHost,
    emailPort,
    emailUser: emailUser ? emailUser.substring(0, 3) + '***' : 'Not set',
    message: emailConfigured 
      ? 'Email service is configured' 
      : 'Email service is NOT configured. Set EMAIL_USER and EMAIL_PASS in environment variables.'
  });
});

// POST /api/license/resend-email/:orderId
// Manually resend license email for an order
router.post('/resend-email/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (!order.licenseKey) {
      return res.status(400).json({
        success: false,
        message: 'No license key found for this order. License may not have been generated yet.'
      });
    }

    if (!order.ipAddress) {
      return res.status(400).json({
        success: false,
        message: 'No IP address found for this order'
      });
    }

    console.log(`📧 Manually resending license email to ${order.userEmail} for order ${order._id}`);
    const emailResult = await sendLicenseEmail(
      order.userEmail,
      order.licenseKey,
      order.product,
      order.amount,
      order.ipAddress
    );

    if (emailResult.success) {
      order.emailSent = true;
      order.emailSentAt = new Date();
      order.emailError = null;
      await order.save();

      return res.json({
        success: true,
        message: 'Email sent successfully',
        messageId: emailResult.messageId
      });
    } else {
      order.emailSent = false;
      order.emailError = emailResult.error;
      await order.save();

      return res.status(500).json({
        success: false,
        message: 'Failed to send email',
        error: emailResult.error
      });
    }
  } catch (error) {
    console.error('Resend email error:', error);
    res.status(500).json({
      success: false,
      message: 'Error resending email',
      error: error.message
    });
  }
});

export default router;

