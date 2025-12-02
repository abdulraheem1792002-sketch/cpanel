import express from 'express';
import { generateLicense } from '../services/cpanelService.js';
import Order from '../models/Order.js';
import License from '../models/License.js';

const router = express.Router();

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

export default router;

