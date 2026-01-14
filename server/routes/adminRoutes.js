import express from 'express';
import mongoose from 'mongoose';
import { authenticate, isAdmin } from '../middleware/auth.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import License from '../models/License.js';
import Subscription from '../models/Subscription.js';
import { expireLicense, reactivateLicenseInManage2 } from '../services/cpanelService.js';

const router = express.Router();

// All admin routes require authentication and admin role
router.use(authenticate);
router.use(isAdmin);

// GET /api/admin/stats - Get dashboard statistics
router.get('/stats', async (req, res) => {
  try {
    const [
      totalUsers,
      totalOrders,
      totalLicenses,
      totalSubscriptions,
      totalRevenue,
      pendingOrders,
      activeSubscriptions,
      activeLicenses
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      Order.countDocuments(),
      License.countDocuments(),
      Subscription.countDocuments(),
      Order.aggregate([
        { $match: { paymentStatus: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Order.countDocuments({ paymentStatus: 'pending' }),
      Subscription.countDocuments({ status: 'active' }),
      License.countDocuments({ status: 'active' })
    ]);

    const revenue = totalRevenue[0]?.total || 0;

    // Get licenses breakdown: from subscriptions vs one-time purchases
    const activeSubscriptionsWithLicenses = await Subscription.find({ 
      status: 'active',
      licenseId: { $ne: null }
    }).select('licenseId');
    
    const subscriptionLicenseIds = activeSubscriptionsWithLicenses
      .map(sub => sub.licenseId)
      .filter(id => id)
      .map(id => id instanceof mongoose.Types.ObjectId ? id : new mongoose.Types.ObjectId(id));
    
    let licensesFromSubscriptions = 0;
    let licensesFromOneTime = activeLicenses;
    
    if (subscriptionLicenseIds.length > 0) {
      licensesFromSubscriptions = await License.countDocuments({ 
        status: 'active',
        _id: { $in: subscriptionLicenseIds }
      });
      licensesFromOneTime = activeLicenses - licensesFromSubscriptions;
    }

    // Get recent orders (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentOrders = await Order.countDocuments({
      createdAt: { $gte: sevenDaysAgo }
    });

    // Get revenue for last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentRevenue = await Order.aggregate([
      {
        $match: {
          paymentStatus: 'completed',
          createdAt: { $gte: thirtyDaysAgo }
        }
      },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalOrders,
        totalLicenses,
        totalSubscriptions,
        totalRevenue: revenue,
        recentRevenue: recentRevenue[0]?.total || 0,
        pendingOrders,
        activeSubscriptions,
        activeLicenses,
        licensesFromSubscriptions,
        licensesFromOneTime,
        recentOrders
      }
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics',
      error: error.message
    });
  }
});

// GET /api/admin/users - Get all users with pagination
router.get('/users', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const search = req.query.search || '';
    const skip = (page - 1) * limit;

    const query = { role: 'user' };
    if (search) {
      query.$or = [
        { email: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } }
      ];
    }

    const [users, total] = await Promise.all([
      User.find(query)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(query)
    ]);

    // Get order and license counts for each user
    const usersWithStats = await Promise.all(
      users.map(async (user) => {
        const userOrders = await Order.find({ userEmail: user.email }).distinct('_id');
        const [orderCount, licenseCount, subscriptionCount] = await Promise.all([
          Order.countDocuments({ userEmail: user.email }),
          License.countDocuments({ orderId: { $in: userOrders } }),
          Subscription.countDocuments({ userEmail: user.email, status: 'active' })
        ]);

        const userObj = user.toObject();
        return {
          ...userObj,
          id: userObj._id,
          orderCount,
          licenseCount,
          subscriptionCount
        };
      })
    );

    res.json({
      success: true,
      users: usersWithStats,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Admin users error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching users',
      error: error.message
    });
  }
});

// GET /api/admin/users/:id - Get single user details
router.get('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const userOrders = await Order.find({ userEmail: user.email }).distinct('_id');
    const [orders, licenses, subscriptions] = await Promise.all([
      Order.find({ userEmail: user.email }).sort({ createdAt: -1 }),
      License.find({ orderId: { $in: userOrders } }),
      Subscription.find({ userEmail: user.email }).sort({ createdAt: -1 })
    ]);

    const userObj = user.toObject();
    res.json({
      success: true,
      user: {
        ...userObj,
        id: userObj._id,
        orders: orders.map(o => ({ ...o.toObject(), id: o._id })),
        licenses: licenses.map(l => ({ ...l.toObject(), id: l._id })),
        subscriptions: subscriptions.map(s => ({ ...s.toObject(), id: s._id }))
      }
    });
  } catch (error) {
    console.error('Admin user detail error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user details',
      error: error.message
    });
  }
});

// PUT /api/admin/users/:id/role - Update user role
router.put('/users/:id/role', async (req, res) => {
  try {
    const { role } = req.body;
    if (!role || !['user', 'admin'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Valid role is required (user or admin)'
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User role updated successfully',
      user
    });
  } catch (error) {
    console.error('Admin update role error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating user role',
      error: error.message
    });
  }
});

// GET /api/admin/orders - Get all orders with pagination
router.get('/orders', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const status = req.query.status;
    const skip = (page - 1) * limit;

    const query = {};
    if (status) {
      query.paymentStatus = status;
    }

    const [orders, total] = await Promise.all([
      Order.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(query)
    ]);

    res.json({
      success: true,
      orders: orders.map(o => {
        const orderObj = o.toObject();
        return { ...orderObj, id: orderObj._id };
      }),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Admin orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching orders',
      error: error.message
    });
  }
});

// GET /api/admin/orders/:id - Get single order details
router.get('/orders/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const license = await License.findOne({ orderId: order._id });

    const orderObj = order.toObject();
    res.json({
      success: true,
      order: {
        ...orderObj,
        id: orderObj._id,
        license: license ? { ...license.toObject(), id: license._id } : null
      }
    });
  } catch (error) {
    console.error('Admin order detail error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching order details',
      error: error.message
    });
  }
});

// PUT /api/admin/orders/:id/status - Update order status
router.put('/orders/:id/status', async (req, res) => {
  try {
    const { paymentStatus } = req.body;
    if (!paymentStatus || !['pending', 'completed', 'failed'].includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Valid payment status is required'
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { paymentStatus },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({
      success: true,
      message: 'Order status updated successfully',
      order
    });
  } catch (error) {
    console.error('Admin update order status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating order status',
      error: error.message
    });
  }
});

// GET /api/admin/licenses - Get all licenses with pagination
router.get('/licenses', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const status = req.query.status;
    const skip = (page - 1) * limit;

    const query = {};
    if (status) {
      query.status = status;
    }

    const [licenses, total] = await Promise.all([
      License.find(query)
        .populate('orderId')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      License.countDocuments(query)
    ]);

    res.json({
      success: true,
      licenses: licenses.map(l => {
        const licenseObj = l.toObject();
        return { ...licenseObj, id: licenseObj._id };
      }),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Admin licenses error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching licenses',
      error: error.message
    });
  }
});

// PUT /api/admin/licenses/:id/status - Update license status
router.put('/licenses/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !['active', 'suspended', 'expired'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Valid license status is required'
      });
    }

    const license = await License.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate('orderId');

    if (!license) {
      return res.status(404).json({
        success: false,
        message: 'License not found'
      });
    }

    res.json({
      success: true,
      message: 'License status updated successfully',
      license
    });
  } catch (error) {
    console.error('Admin update license status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating license status',
      error: error.message
    });
  }
});

// GET /api/admin/subscriptions - Get all subscriptions with pagination
router.get('/subscriptions', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const status = req.query.status;
    const skip = (page - 1) * limit;

    const query = {};
    if (status) {
      query.status = status;
    }

    const [subscriptions, total] = await Promise.all([
      Subscription.find(query)
        .populate('licenseId')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Subscription.countDocuments(query)
    ]);

    res.json({
      success: true,
      subscriptions: subscriptions.map(s => {
        const subObj = s.toObject();
        return { ...subObj, id: subObj._id };
      }),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Admin subscriptions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching subscriptions',
      error: error.message
    });
  }
});

// PUT /api/admin/subscriptions/:id/status - Update subscription status
router.put('/subscriptions/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !['active', 'past_due', 'canceled', 'expired'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Valid subscription status is required'
      });
    }

    const subscription = await Subscription.findById(req.params.id);

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    // Update subscription status
    subscription.status = status;
    
    // If reactivating subscription, also reactivate the license
    if (status === 'active') {
      subscription.cancelAtPeriodEnd = false;
      subscription.canceledAt = null;
      
      // Reactivate license in Manage2 portal
      if (subscription.licenseKey) {
        try {
          const reactivateResult = await reactivateLicenseInManage2(subscription.licenseKey);
          if (reactivateResult.success) {
            console.log(`✅ License ${subscription.licenseKey} reactivated in Manage2`);
          } else {
            console.warn(`⚠️  Failed to reactivate license in Manage2: ${reactivateResult.error}`);
          }
        } catch (error) {
          console.error('❌ Error reactivating license in Manage2:', error);
        }
      } else {
        console.warn('⚠️  No license key found for subscription, cannot reactivate in Manage2');
      }
      
      // Reactivate associated license in database
      if (subscription.licenseId) {
        await License.findByIdAndUpdate(subscription.licenseId, { status: 'active' });
      }
    }
    
    // If cancelling/expiring subscription, suspend the license
    if (status === 'canceled' || status === 'expired') {
      subscription.canceledAt = subscription.canceledAt || new Date();
      
      // Expire license in Manage2 portal if license key exists
      if (subscription.licenseKey && subscription.ipAddress) {
        try {
          const expireResult = await expireLicense(subscription.licenseKey, subscription.ipAddress);
          if (expireResult.success) {
            console.log(`✅ License ${subscription.licenseKey} expired in Manage2`);
          } else {
            console.warn(`⚠️  Failed to expire license in Manage2: ${expireResult.error}`);
          }
        } catch (error) {
          console.error('❌ Error expiring license in Manage2:', error);
        }
      }
      
      // Suspend associated license in database
      if (subscription.licenseId) {
        await License.findByIdAndUpdate(subscription.licenseId, { status: 'suspended' });
      }
    }

    await subscription.save();
    
    // Fetch updated subscription with populated license
    const updatedSubscription = await Subscription.findById(req.params.id).populate('licenseId');

    res.json({
      success: true,
      message: 'Subscription status updated successfully',
      subscription: updatedSubscription
    });
  } catch (error) {
    console.error('Admin update subscription status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating subscription status',
      error: error.message
    });
  }
});

// DELETE /api/admin/users/:id - Delete user (soft delete by deactivating)
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Don't allow deleting admin users
    if (user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Cannot delete admin users'
      });
    }

    // For now, we'll just remove the user
    // In production, you might want to soft delete
    await User.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Admin delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting user',
      error: error.message
    });
  }
});

export default router;

