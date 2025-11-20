import express from 'express';
import { generateLicense } from '../services/cpanelService.js';
import Order from '../models/Order.js';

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

    // Generate license
    const result = await generateLicense(product, orderId);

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

export default router;

