import express from 'express';
import Stripe from 'stripe';
import Order from '../models/Order.js';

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

    const { items, userEmail, ipAddress, paymentMethod, isSubscription } = req.body;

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

    // Validate IP address format (IPv4)
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    if (!ipAddress || !ipAddress.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Server IP address is required'
      });
    }

    if (!ipRegex.test(ipAddress.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid IPv4 address (e.g., 192.168.1.1)'
      });
    }

    // Create line items for Stripe
    const lineItems = items.map(item => {
      if (!item.price || item.price <= 0) {
        throw new Error(`Invalid price for item: ${item.name || item.id}`);
      }
      
      return {
        price_data: {
          currency: 'usd',
          product_data: {
            name: `${item.name || item.id} License`,
            description: item.description || item.accountLimit || `${item.name || item.id} cPanel License`
          },
          unit_amount: Math.round(item.price * 100) // Convert to cents
        },
        quantity: item.quantity || 1
      };
    });

    // Determine if this is a subscription or one-time payment
    const isSub = isSubscription === true || isSubscription === 'true';
    const paymentPref = paymentMethod || 'automatic'; // 'automatic' or 'manual'

    // Create Stripe checkout session
    // Normalize FRONTEND_URL to prevent double slashes
    const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
    
    const sessionConfig = {
      payment_method_types: ['card'],
      line_items: lineItems,
      customer_email: normalizedEmail,
      success_url: `${frontendUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/checkout`,
      metadata: {
        userEmail: normalizedEmail,
        ipAddress: ipAddress.trim(),
        items: JSON.stringify(items),
        paymentMethod: paymentPref,
        isSubscription: isSub.toString()
      }
    };

    if (isSub && paymentPref === 'automatic') {
      // Create subscription with automatic renewal
      sessionConfig.mode = 'subscription';
      sessionConfig.subscription_data = {
        metadata: {
          userEmail: normalizedEmail,
          ipAddress: ipAddress.trim(),
          items: JSON.stringify(items)
        }
      };
      // Set billing cycle to monthly
      sessionConfig.line_items = items.map(item => ({
        price_data: {
          currency: 'usd',
          product_data: {
            name: `${item.name || item.id} License`,
            description: item.description || item.accountLimit || `${item.name || item.id} cPanel License (Monthly Subscription)`
          },
          recurring: {
            interval: 'month'
          },
          unit_amount: Math.round(item.price * 100)
        },
        quantity: item.quantity || 1
      }));
    } else {
      // One-time payment (for manual subscriptions or one-time purchases)
      sessionConfig.mode = 'payment';
    }

    const session = await stripe.checkout.sessions.create(sessionConfig);

    // Create order records
    for (const item of items) {
      await Order.create({
        userEmail: normalizedEmail,
        product: item.id,
        amount: item.price * (item.quantity || 1),
        paymentStatus: 'pending',
        stripeSessionId: session.id,
        ipAddress: ipAddress.trim()
      });
    }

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

export default router;

