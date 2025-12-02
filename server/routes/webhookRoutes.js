import express from 'express';
import Stripe from 'stripe';
import Order from '../models/Order.js';
import { generateLicense } from '../services/cpanelService.js';
import { sendLicenseEmail } from '../services/emailService.js';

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
    console.warn('⚠️  Stripe secret key not configured. Webhook processing will fail.');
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

// POST /api/webhook
router.post('/', async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    // Get Stripe instance (lazy initialization)
    const stripe = getStripe();
    
    // Check if Stripe is configured
    if (!stripe) {
      console.error('❌ Stripe is not configured. Cannot process webhook.');
      return res.status(500).json({ 
        error: 'Stripe is not configured. Please set STRIPE_SECRET_KEY in environment variables.' 
      });
    }

    if (webhookSecret) {
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } else {
      // For development, parse the event directly
      event = req.body;
      console.log('⚠️  Webhook secret not configured. Using direct event parsing.');
    }
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;

    try {
      // Find orders with this session ID
      const orders = await Order.find({ 
        stripeSessionId: session.id,
        paymentStatus: 'pending'
      });

      if (orders.length === 0) {
        console.log('No pending orders found for session:', session.id);
        return res.json({ received: true });
      }

      // Process each order
      for (const order of orders) {
        // Update payment status
        order.paymentStatus = 'completed';
        order.stripePaymentIntentId = session.payment_intent;
        await order.save();

        // Get IP address from order or session metadata
        const ipAddress = order.ipAddress || session.metadata?.ipAddress;
        
        if (!ipAddress) {
          console.error(`❌ No IP address found for order ${order._id}. Cannot generate license.`);
          continue;
        }

        // Generate license
        console.log(`Generating license for order ${order._id}, product: ${order.product}, IP: ${ipAddress}`);
        const licenseResult = await generateLicense(order.product, order._id, ipAddress);

        if (licenseResult.success) {
          // Update order with license key
          order.licenseKey = licenseResult.licenseKey;
          await order.save();

          // Send confirmation email
          await sendLicenseEmail(
            order.userEmail,
            licenseResult.licenseKey,
            order.product,
            order.amount,
            ipAddress
          );

          console.log(`✅ License generated and email sent for order ${order._id}`);
        } else {
          console.error(`❌ Failed to generate license for order ${order._id}`);
        }
      }

      res.json({ received: true });
    } catch (error) {
      console.error('Error processing webhook:', error);
      res.status(500).json({ error: 'Error processing webhook' });
    }
  } else if (event.type === 'payment_intent.succeeded') {
    console.log('Payment succeeded:', event.data.object.id);
    res.json({ received: true });
  } else {
    console.log(`Unhandled event type: ${event.type}`);
    res.json({ received: true });
  }
});

export default router;

