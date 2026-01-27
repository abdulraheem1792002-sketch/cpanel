import express from 'express';
import Stripe from 'stripe';
import Order from '../models/Order.js';
import Subscription from '../models/Subscription.js';

const router = express.Router();

// Lazy initialization function for Stripe
let stripeInstance = null;
let stripeInitialized = false;

const getStripe = () => {
  if (stripeInitialized) {
    return stripeInstance;
  }

  // Initialize Stripe with validation (lazy - called when needed)
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY ? process.env.STRIPE_SECRET_KEY.trim() : null;
  const isStripeConfigured = stripeSecretKey && 
    stripeSecretKey !== 'sk_test_your_stripe_secret_key' && 
    stripeSecretKey !== '' &&
    stripeSecretKey.length > 0 &&
    (stripeSecretKey.startsWith('sk_test_') || stripeSecretKey.startsWith('sk_live_'));

  if (!isStripeConfigured) {
    console.warn('⚠️  Stripe secret key not configured. Checkout will fail.');
    if (process.env.NODE_ENV !== 'production') {
      console.log('💡 Debug - STRIPE_SECRET_KEY value:', stripeSecretKey ? `"${stripeSecretKey.substring(0, 20)}..."` : 'undefined');
    }
    stripeInstance = null;
  } else {
    stripeInstance = new Stripe(stripeSecretKey);
  }

  stripeInitialized = true;
  return stripeInstance;
};

// POST /api/create-checkout-session
router.post('/create-checkout-session', async (req, res) => {
  try {
    // Get Stripe instance (lazy initialization)
    const stripe = getStripe();
    
    // Check if Stripe is configured
    if (!stripe) {
      return res.status(500).json({
        success: false,
        message: 'Stripe is not configured. Please set STRIPE_SECRET_KEY in environment variables.'
      });
    }

    const { items, userEmail, licenseDetails } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No items in cart'
      });
    }

    if (!userEmail || !userEmail.includes('@')) {
      return res.status(400).json({
        success: false,
        message: 'Valid email address is required'
      });
    }

    // Normalize email to lowercase for consistency
    const normalizedEmail = userEmail.toLowerCase().trim();

    // Validate license details (each license must have its own IP)
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    
    // Use licenseDetails if provided (new format with individual IPs), otherwise fall back to items
    const licensesToProcess = licenseDetails || items;
    
    if (!licensesToProcess || licensesToProcess.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No license details provided'
      });
    }

    // Validate each license has a valid IP
    for (let i = 0; i < licensesToProcess.length; i++) {
      const license = licensesToProcess[i];
      const ip = license.ipAddress?.trim();
      
      if (!ip) {
        return res.status(400).json({
          success: false,
          message: `IP address is required for license ${i + 1} (${license.productName || license.name || license.productId || license.id})`
        });
      }
      
      if (!ipRegex.test(ip)) {
        return res.status(400).json({
          success: false,
          message: `Invalid IP address format for license ${i + 1}. Please use IPv4 format (e.g., 192.168.1.1)`
        });
      }
    }

    // Check for duplicate IPs within the cart
    const ips = licensesToProcess.map(l => l.ipAddress?.trim());
    const duplicateIps = ips.filter((ip, idx) => ips.indexOf(ip) !== idx);
    if (duplicateIps.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Each license must have a unique IP address. Duplicate IPs found: ${[...new Set(duplicateIps)].join(', ')}`
      });
    }

    // Check for existing active subscriptions with the same IP and product type
    // Only check subscriptions for the current user (by email)
    // Users can buy different product types on the same IP (upgrade/downgrade)
    // but cannot buy the same product type twice on the same IP
    const existingLicenseConflicts = [];
    
    for (const license of licensesToProcess) {
      const ip = license.ipAddress?.trim();
      const productId = (license.productId || license.id || '').toLowerCase();
      
      // Check if there's an active subscription for this IP and product type for THIS USER ONLY
      const existingSubscription = await Subscription.findOne({
        userEmail: normalizedEmail, // Only check subscriptions for the current user
        ipAddress: ip,
        product: productId,
        status: { $in: ['active', 'past_due'] },
        cancelAtPeriodEnd: { $ne: true } // Exclude subscriptions that are set to cancel
      });
      
      if (existingSubscription) {
        existingLicenseConflicts.push({
          ip,
          product: license.productName || license.name || productId,
          existingProduct: existingSubscription.product
        });
      }
    }
    
    if (existingLicenseConflicts.length > 0) {
      const conflictMessages = existingLicenseConflicts.map(c => 
        `${c.product} on IP ${c.ip}`
      );
      return res.status(400).json({
        success: false,
        message: `You already have an active license for: ${conflictMessages.join(', ')}. Your existing license will auto-renew. If you want to change your plan, please cancel the existing subscription first or choose a different license type to upgrade/downgrade.`,
        conflicts: existingLicenseConflicts
      });
    }

    // Create line items for Stripe - each license is a separate subscription item
    // All licenses are monthly subscriptions
    const lineItems = licensesToProcess.map((license, index) => {
      const price = license.price;
      const name = license.productName || license.name || license.productId || license.id;
      
      if (!price || price <= 0) {
        throw new Error(`Invalid price for license: ${name}`);
      }
      
      return {
        price_data: {
          currency: 'usd',
          product_data: {
            name: `${name} License`,
            description: `cPanel ${name} License - IP: ${license.ipAddress?.trim()}`,
            metadata: {
              ip_address: license.ipAddress?.trim(),
              license_index: index.toString()
            }
          },
          recurring: {
            interval: 'month'
          },
          unit_amount: Math.round(price * 100) // Convert to cents
        },
        quantity: 1
      };
    });

    // Create Stripe checkout session
    // Normalize FRONTEND_URL to prevent double slashes
    const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
    
    const sessionConfig = {
      payment_method_types: ['card'],
      mode: 'subscription', // All licenses are subscriptions
      line_items: lineItems,
      customer_email: normalizedEmail,
      success_url: `${frontendUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/checkout`,
      subscription_data: {
        metadata: {
          userEmail: normalizedEmail,
          licenseDetails: JSON.stringify(licensesToProcess.map(l => ({
            productId: l.productId || l.id,
            productName: l.productName || l.name,
            price: l.price,
            ipAddress: l.ipAddress?.trim()
          })))
        }
      },
      metadata: {
        userEmail: normalizedEmail,
        licenseCount: licensesToProcess.length.toString(),
        licenseDetails: JSON.stringify(licensesToProcess.map(l => ({
          productId: l.productId || l.id,
          productName: l.productName || l.name,
          price: l.price,
          ipAddress: l.ipAddress?.trim()
        })))
      }
    };

    const session = await stripe.checkout.sessions.create(sessionConfig);

    // Create order records - one for each license with its specific IP
    for (let i = 0; i < licensesToProcess.length; i++) {
      const license = licensesToProcess[i];
      await Order.create({
        userEmail: normalizedEmail,
        product: license.productId || license.id,
        amount: license.price,
        paymentStatus: 'pending',
        stripeSessionId: session.id,
        ipAddress: license.ipAddress?.trim(),
        licenseIndex: i // Track which license this order is for
      });
    }

    console.log(`✅ Created checkout session ${session.id} for ${licensesToProcess.length} license(s)`);
    licensesToProcess.forEach((l, i) => {
      console.log(`   License ${i + 1}: ${l.productName || l.name || l.productId || l.id} - IP: ${l.ipAddress?.trim()}`);
    });

    res.json({
      success: true,
      sessionId: session.id,
      url: session.url
    });
  } catch (error) {
    console.error('Stripe checkout error:', error);
    console.error('Error details:', {
      message: error.message,
      type: error.type,
      code: error.code,
      stack: error.stack
    });
    
    // Provide more specific error messages
    let errorMessage = 'Error creating checkout session';
    if (error.type === 'StripeInvalidRequestError') {
      errorMessage = `Stripe error: ${error.message}`;
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    res.status(500).json({
      success: false,
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// GET /api/checkout/session/:sessionId/amount
// Get order total by Stripe session ID (public endpoint for conversion tracking)
// This doesn't require authentication because the session ID itself is a form of verification
router.get('/checkout/session/:sessionId/amount', async (req, res) => {
  try {
    const { sessionId } = req.params;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: 'Session ID is required'
      });
    }

    // Find all orders for this session ID
    // Note: We don't filter by user email here since this is a public endpoint
    // The session ID itself provides security (only someone with the session ID can access it)
    const orders = await Order.find({
      stripeSessionId: sessionId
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
      orderCount: orders.length
    });
  } catch (error) {
    console.error('Get order amount by session error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving order amount',
      error: error.message
    });
  }
});

export default router;
