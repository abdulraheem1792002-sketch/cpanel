import express from 'express';
import mongoose from 'mongoose';
import { authenticate, isAdmin } from '../middleware/auth.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import License from '../models/License.js';
import Subscription from '../models/Subscription.js';
import { expireLicense, reactivateLicenseInManage2, generateLicense } from '../services/cpanelService.js';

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

// ============================================
// INTERNAL ADMIN LICENSE MANAGEMENT
// ============================================

// GET /api/admin/internal-licenses - Get all admin-registered licenses
router.get('/internal-licenses', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const status = req.query.status;
    const skip = (page - 1) * limit;

    const query = { isAdminRegistered: true };
    if (status) {
      query.status = status;
    }

    const [licenses, total] = await Promise.all([
      License.find(query)
        .populate('registeredBy', 'name email')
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
    console.error('Admin internal licenses error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching admin licenses',
      error: error.message
    });
  }
});

// POST /api/admin/internal-licenses/register - Register a new license (admin only, no payment)
router.post('/internal-licenses/register', async (req, res) => {
  try {
    const { product, ipAddress, userEmail, adminNotes } = req.body;
    const adminId = req.user._id; // Admin user ID from auth middleware

    // Validation
    if (!product || !['admin', 'pro', 'plus', 'premier'].includes(product)) {
      return res.status(400).json({
        success: false,
        message: 'Valid product is required (admin, pro, plus, or premier)'
      });
    }

    if (!ipAddress || !ipAddress.trim()) {
      return res.status(400).json({
        success: false,
        message: 'IP address is required'
      });
    }

    // Validate IP address format
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    if (!ipRegex.test(ipAddress.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid IP address format. Must be a valid IPv4 address.'
      });
    }

    // Validate user email if provided
    let targetUser = null;
    if (userEmail) {
      targetUser = await User.findOne({ email: userEmail.toLowerCase().trim() });
      if (!targetUser) {
        return res.status(404).json({
          success: false,
          message: 'User not found with the provided email'
        });
      }
    }

    // Create a tracking order record for admin licenses (for reporting)
    const adminOrder = await Order.create({
      userEmail: userEmail || req.user.email,
      product,
      amount: 0, // No payment for admin licenses
      paymentStatus: 'completed', // Mark as completed since it's admin-registered
      ipAddress: ipAddress.trim(),
      stripeSessionId: null,
      stripePaymentIntentId: null
    });

    // Generate license using the cPanel service
    // Pass the order ID as ObjectId string - generateLicense will use it but we'll replace the license record
    let licenseResult;
    try {
      licenseResult = await generateLicense(product, adminOrder._id.toString(), ipAddress.trim());
    } catch (error) {
      // Clean up the order if license generation failed
      await Order.findByIdAndDelete(adminOrder._id);
      console.error('License generation error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to generate license',
        error: error.message || 'Unknown error during license generation'
      });
    }

    if (!licenseResult || !licenseResult.success) {
      // Clean up the order if license generation failed
      await Order.findByIdAndDelete(adminOrder._id);
      return res.status(500).json({
        success: false,
        message: 'Failed to generate license',
        error: licenseResult?.error || 'Unknown error'
      });
    }

    // Delete the license created by generateLicense (if it exists) so we can create our own with admin tracking
    if (licenseResult.license && licenseResult.license._id) {
      try {
        await License.findByIdAndDelete(licenseResult.license._id);
      } catch (deleteError) {
        // If deletion fails, try to find and delete by licenseKey instead
        console.warn('Failed to delete license by ID, trying by licenseKey:', deleteError.message);
        await License.findOneAndDelete({ licenseKey: licenseResult.licenseKey });
      }
    }

    // Create license record with admin tracking
    let license;
    try {
      license = await License.create({
        licenseKey: licenseResult.licenseKey,
        product,
        orderId: adminOrder._id, // Link to the admin order for tracking (ObjectId)
        status: 'active',
        ipAddress: ipAddress.trim(),
        isAdminRegistered: true,
        registeredBy: adminId,
        adminNotes: adminNotes || null
      });
    } catch (createError) {
      // If creation fails (e.g., duplicate key), try to update existing license
      if (createError.code === 11000) { // Duplicate key error
        console.warn('License key already exists, updating existing license');
        license = await License.findOneAndUpdate(
          { licenseKey: licenseResult.licenseKey },
          {
            product,
            orderId: adminOrder._id,
            status: 'active',
            ipAddress: ipAddress.trim(),
            isAdminRegistered: true,
            registeredBy: adminId,
            adminNotes: adminNotes || null
          },
          { new: true }
        );
      } else {
        // Clean up the order if license creation failed
        await Order.findByIdAndDelete(adminOrder._id);
        throw createError;
      }
    }

    // Update the order with the license key
    adminOrder.licenseKey = licenseResult.licenseKey;
    await adminOrder.save();

    // Populate the license with admin info
    const populatedLicense = await License.findById(license._id)
      .populate('registeredBy', 'name email');

    console.log(`✅ Admin license registered: ${licenseResult.licenseKey} by admin ${req.user.email} for IP ${ipAddress.trim()}`);

    res.json({
      success: true,
      message: 'License registered successfully',
      license: {
        ...populatedLicense.toObject(),
        id: populatedLicense._id
      },
      orderId: adminOrder._id
    });
  } catch (error) {
    console.error('Admin register license error:', error);
    res.status(500).json({
      success: false,
      message: 'Error registering license',
      error: error.message
    });
  }
});

// DELETE /api/admin/internal-licenses/:id/cancel - Cancel an admin-registered license
router.delete('/internal-licenses/:id/cancel', async (req, res) => {
  try {
    const licenseId = req.params.id;
    const adminId = req.user._id;

    // Find the license
    const license = await License.findById(licenseId);
    if (!license) {
      return res.status(404).json({
        success: false,
        message: 'License not found'
      });
    }

    // Verify it's an admin-registered license
    if (!license.isAdminRegistered) {
      return res.status(400).json({
        success: false,
        message: 'This license was not registered by an admin. Use the regular license cancellation process.'
      });
    }

    // Update license status to expired
    license.status = 'expired';
    await license.save();

    // Optionally expire the license in cPanel Manage2 portal
    if (license.licenseKey && license.ipAddress) {
      try {
        const expireResult = await expireLicense(license.licenseKey, license.ipAddress);
        if (expireResult.success) {
          console.log(`✅ License ${license.licenseKey} expired in Manage2`);
        } else {
          console.warn(`⚠️  Failed to expire license in Manage2: ${expireResult.error}`);
        }
      } catch (error) {
        console.error('❌ Error expiring license in Manage2:', error);
        // Continue even if Manage2 expiration fails
      }
    }

    console.log(`✅ Admin license cancelled: ${license.licenseKey} by admin ${req.user.email}`);

    res.json({
      success: true,
      message: 'License cancelled successfully',
      license: {
        ...license.toObject(),
        id: license._id
      }
    });
  } catch (error) {
    console.error('Admin cancel license error:', error);
    res.status(500).json({
      success: false,
      message: 'Error cancelling license',
      error: error.message
    });
  }
});

// GET /api/admin/internal-licenses/stats - Get statistics for admin-registered licenses
router.get('/internal-licenses/stats', async (req, res) => {
  try {
    const [
      totalAdminLicenses,
      activeAdminLicenses,
      expiredAdminLicenses,
      suspendedAdminLicenses
    ] = await Promise.all([
      License.countDocuments({ isAdminRegistered: true }),
      License.countDocuments({ isAdminRegistered: true, status: 'active' }),
      License.countDocuments({ isAdminRegistered: true, status: 'expired' }),
      License.countDocuments({ isAdminRegistered: true, status: 'suspended' })
    ]);

    // Get licenses by admin
    const licensesByAdmin = await License.aggregate([
      { $match: { isAdminRegistered: true } },
      { $group: {
          _id: '$registeredBy',
          count: { $sum: 1 },
          active: {
            $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
          }
        }
      },
      { $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'admin'
        }
      },
      { $unwind: { path: '$admin', preserveNullAndEmptyArrays: true } },
      { $project: {
          adminName: '$admin.name',
          adminEmail: '$admin.email',
          count: 1,
          active: 1
        }
      },
      { $sort: { count: -1 } }
    ]);

    res.json({
      success: true,
      stats: {
        total: totalAdminLicenses,
        active: activeAdminLicenses,
        expired: expiredAdminLicenses,
        suspended: suspendedAdminLicenses,
        byAdmin: licensesByAdmin
      }
    });
  } catch (error) {
    console.error('Admin internal licenses stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics',
      error: error.message
    });
  }
});

export default router;

