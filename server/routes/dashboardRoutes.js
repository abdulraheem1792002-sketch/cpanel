import express from 'express';
import { authenticate } from '../middleware/auth.js';
import Subscription from '../models/Subscription.js';
import License from '../models/License.js';
import Order from '../models/Order.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// GET /api/dashboard/licenses
// Get all licenses for the current user
router.get('/licenses', async (req, res) => {
  try {
    const userEmail = req.user.email.toLowerCase().trim();

    // Get all subscriptions with licenses (case-insensitive matching)
    const subscriptions = await Subscription.find({
      userEmail: { $regex: new RegExp(`^${userEmail}$`, 'i') }
    })
      .populate('licenseId')
      .sort({ createdAt: -1 });

    // Format licenses from subscriptions
    const licenses = subscriptions
      .filter(sub => sub.licenseKey)
      .map(sub => ({
        id: sub.licenseId?._id || sub._id,
        licenseKey: sub.licenseKey,
        product: sub.product,
        status: sub.status === 'active' ? 'active' : 'suspended',
        ipAddress: sub.ipAddress,
        createdAt: sub.createdAt,
        expiresAt: sub.currentPeriodEnd,
        isSubscription: true,
        subscriptionId: sub._id,
        nextBillingDate: sub.nextBillingDate,
        paymentMethod: sub.paymentMethod
      }));

    // Collect all license keys from subscriptions to avoid duplicates
    const subscriptionLicenseKeys = new Set(licenses.map(l => l.licenseKey));

    // Get standalone licenses (from one-time purchases that DON'T have a subscription)
    // This handles legacy orders or edge cases where orders exist without subscriptions
    const orders = await Order.find({
      userEmail: { $regex: new RegExp(`^${userEmail}$`, 'i') },
      licenseKey: { $ne: null }
    }).sort({ createdAt: -1 });

    // Only add orders that don't already have a subscription (avoid duplicates)
    orders.forEach(order => {
      // Skip if this license key is already shown from a subscription
      if (subscriptionLicenseKeys.has(order.licenseKey)) {
        return;
      }
      
      licenses.push({
        id: order._id,
        licenseKey: order.licenseKey,
        product: order.product,
        status: 'active',
        ipAddress: order.ipAddress,
        createdAt: order.createdAt,
        expiresAt: null,
        isSubscription: false,
        subscriptionId: null,
        nextBillingDate: null,
        paymentMethod: null
      });
    });

    res.json({
      success: true,
      licenses: licenses.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    });
  } catch (error) {
    console.error('Get licenses error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving licenses',
      error: error.message
    });
  }
});

// GET /api/dashboard/subscriptions
// Get all subscriptions for the current user
router.get('/subscriptions', async (req, res) => {
  try {
    const userEmail = req.user.email.toLowerCase().trim();

    // Use case-insensitive email matching to handle any legacy data
    const subscriptions = await Subscription.find({
      userEmail: { $regex: new RegExp(`^${userEmail}$`, 'i') }
    })
      .populate('licenseId')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      subscriptions: subscriptions.map(sub => ({
        id: sub._id,
        product: sub.product,
        amount: sub.amount,
        status: sub.status,
        licenseKey: sub.licenseKey,
        ipAddress: sub.ipAddress,
        paymentMethod: sub.paymentMethod,
        currentPeriodStart: sub.currentPeriodStart,
        currentPeriodEnd: sub.currentPeriodEnd,
        nextBillingDate: sub.nextBillingDate,
        purchaseDay: sub.purchaseDay,
        cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
        createdAt: sub.createdAt
      }))
    });
  } catch (error) {
    console.error('Get subscriptions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving subscriptions',
      error: error.message
    });
  }
});

// GET /api/dashboard/orders
// Get all orders for the current user
router.get('/orders', async (req, res) => {
  try {
    const userEmail = req.user.email.toLowerCase().trim();

    // Use case-insensitive email matching to handle any legacy data
    const orders = await Order.find({
      userEmail: { $regex: new RegExp(`^${userEmail}$`, 'i') }
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      orders: orders.map(order => ({
        id: order._id,
        product: order.product,
        amount: order.amount,
        paymentStatus: order.paymentStatus,
        licenseKey: order.licenseKey,
        ipAddress: order.ipAddress,
        createdAt: order.createdAt,
        emailSent: order.emailSent
      }))
    });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving orders',
      error: error.message
    });
  }
});

// GET /api/dashboard/orders/session/:sessionId
// Get order total by Stripe session ID (for conversion tracking)
router.get('/orders/session/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userEmail = req.user.email.toLowerCase().trim();

    // Find all orders for this session ID and user
    const orders = await Order.find({
      stripeSessionId: sessionId,
      userEmail: { $regex: new RegExp(`^${userEmail}$`, 'i') }
    });

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No orders found for this session'
      });
    }

    // Calculate total amount
    const totalAmount = orders.reduce((sum, order) => sum + (order.amount || 0), 0);

    res.json({
      success: true,
      totalAmount,
      orderCount: orders.length,
      orders: orders.map(order => ({
        id: order._id,
        product: order.product,
        amount: order.amount,
        paymentStatus: order.paymentStatus
      }))
    });
  } catch (error) {
    console.error('Get order by session error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving order total',
      error: error.message
    });
  }
});

// GET /api/dashboard/stats
// Get dashboard statistics
router.get('/stats', async (req, res) => {
  try {
    const userEmail = req.user.email.toLowerCase().trim();

    // Use case-insensitive email matching to handle any legacy data
    const [subscriptions, orders, activeLicenses] = await Promise.all([
      Subscription.countDocuments({ userEmail: { $regex: new RegExp(`^${userEmail}$`, 'i') }, status: 'active' }),
      Order.countDocuments({ userEmail: { $regex: new RegExp(`^${userEmail}$`, 'i') } }),
      Subscription.countDocuments({ userEmail: { $regex: new RegExp(`^${userEmail}$`, 'i') }, status: 'active', licenseKey: { $ne: null } })
    ]);

    res.json({
      success: true,
      stats: {
        activeSubscriptions: subscriptions,
        totalOrders: orders,
        activeLicenses: activeLicenses
      }
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving statistics',
      error: error.message
    });
  }
});

export default router;

