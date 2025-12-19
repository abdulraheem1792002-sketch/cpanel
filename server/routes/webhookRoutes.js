import express from 'express';
import Stripe from 'stripe';
import Order from '../models/Order.js';
import Subscription from '../models/Subscription.js';
import License from '../models/License.js';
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
  console.log('📥 Webhook received');
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  // Log webhook details for debugging
  console.log('🔍 Webhook Debug Info:');
  console.log('  - Has signature header:', !!sig);
  console.log('  - Has webhook secret:', !!webhookSecret);
  console.log('  - Request body type:', typeof req.body);
  console.log('  - Request body is Buffer:', Buffer.isBuffer(req.body));
  console.log('  - Request body length:', req.body ? req.body.length : 0);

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

    if (webhookSecret && sig) {
      // Verify webhook signature
      // Use rawBody if available (from middleware), otherwise use req.body
      const rawBody = req.rawBody || req.body;
      try {
        event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
        console.log('✅ Webhook signature verified successfully');
      } catch (verifyError) {
        console.error('❌ Webhook signature verification failed:', verifyError.message);
        console.error('💡 Troubleshooting:');
        console.error('   1. Check if STRIPE_WEBHOOK_SECRET matches the secret in Stripe Dashboard');
        console.error('   2. If using ngrok, make sure the raw body is preserved');
        console.error('   3. Verify the webhook endpoint URL in Stripe matches your server URL');
        console.error('   4. Check if the webhook secret is for the correct environment (test vs live)');
        
        // In development, allow processing without verification if secret is wrong
        if (process.env.NODE_ENV === 'development' && !webhookSecret.startsWith('whsec_')) {
          console.warn('⚠️  Development mode: Attempting to parse event without verification');
          try {
            // Try to parse as JSON if it's a string
            const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
            event = body;
            console.log('⚠️  Using unverified event in development mode');
          } catch (parseError) {
            return res.status(400).json({ 
              error: 'Webhook signature verification failed',
              details: verifyError.message,
              suggestion: 'Check STRIPE_WEBHOOK_SECRET in your .env file'
            });
          }
        } else {
          return res.status(400).json({ 
            error: 'Webhook signature verification failed',
            details: verifyError.message,
            suggestion: 'Verify STRIPE_WEBHOOK_SECRET matches the secret in Stripe Dashboard'
          });
        }
      }
    } else {
      // No webhook secret configured - for development only
      if (!webhookSecret) {
        console.warn('⚠️  Webhook secret not configured. Using direct event parsing (development mode).');
        console.warn('⚠️  WARNING: This is not secure for production!');
      }
      if (!sig) {
        console.warn('⚠️  No stripe-signature header found. Using direct event parsing (development mode).');
      }
      
      // Try to parse the body
      try {
        const body = Buffer.isBuffer(req.body) ? req.body.toString() : req.body;
        event = typeof body === 'string' ? JSON.parse(body) : body;
        console.log('⚠️  Using unverified event (development mode)');
      } catch (parseError) {
        console.error('❌ Failed to parse webhook body:', parseError.message);
        return res.status(400).json({ 
          error: 'Failed to parse webhook body',
          details: parseError.message
        });
      }
    }
  } catch (err) {
    console.error('❌ Error processing webhook:', err.message);
    console.error('   Stack:', err.stack);
    return res.status(400).json({ 
      error: 'Error processing webhook',
      details: err.message
    });
  }

  // Handle the event
  console.log(`📨 Processing webhook event: ${event.type}`);
  
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    console.log(`💳 Checkout session completed: ${session.id}`);

    try {
      const isSubscription = session.mode === 'subscription';
      const paymentMethod = session.metadata?.paymentMethod || 'automatic';
      const ipAddress = session.metadata?.ipAddress;

      if (isSubscription && session.subscription) {
        // Handle subscription creation
        await handleSubscriptionCreated(session, paymentMethod, ipAddress);
      } else {
        // Handle one-time payment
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
          const orderIpAddress = order.ipAddress || ipAddress;
          
          if (!orderIpAddress) {
            console.error(`❌ No IP address found for order ${order._id}. Cannot generate license.`);
            continue;
          }

          // Generate license
          console.log(`Generating license for order ${order._id}, product: ${order.product}, IP: ${orderIpAddress}`);
          const licenseResult = await generateLicense(order.product, order._id, orderIpAddress);

          if (licenseResult.success) {
            // Update order with license key
            order.licenseKey = licenseResult.licenseKey;
            await order.save();

            // Send confirmation email
            console.log(`📧 Attempting to send license email to ${order.userEmail} for order ${order._id}`);
            console.log(`📧 Email configuration check:`, {
              EMAIL_USER: process.env.EMAIL_USER ? 'Set' : 'NOT SET',
              EMAIL_PASS: process.env.EMAIL_PASS ? 'Set' : 'NOT SET',
              EMAIL_HOST: process.env.EMAIL_HOST || 'smtp.office365.com (default)',
              EMAIL_PORT: process.env.EMAIL_PORT || '587 (default)'
            });
            
            const emailResult = await sendLicenseEmail(
              order.userEmail,
              licenseResult.licenseKey,
              order.product,
              order.amount,
              orderIpAddress
            );

            if (emailResult.success) {
              console.log(`✅ License generated and email sent successfully for order ${order._id}`);
              console.log(`✅ Email message ID: ${emailResult.messageId}`);
              order.emailSent = true;
              order.emailSentAt = new Date();
              await order.save();
            } else {
              console.error(`❌ Failed to send email for order ${order._id}:`, emailResult.error);
              console.error(`❌ Email error details:`, JSON.stringify(emailResult, null, 2));
              order.emailSent = false;
              order.emailError = emailResult.error;
              await order.save();
              console.log(`⚠️  IMPORTANT: License key for order ${order._id} (${order.userEmail}): ${licenseResult.licenseKey}`);
              console.log(`⚠️  You can manually resend the email using: POST /api/license/resend-email/${order._id}`);
            }
          } else {
            console.error(`❌ Failed to generate license for order ${order._id}:`, licenseResult.error || 'Unknown error');
          }
        }
      }

      res.json({ received: true });
    } catch (error) {
      console.error('Error processing webhook:', error);
      res.status(500).json({ error: 'Error processing webhook' });
    }
  } else if (event.type === 'customer.subscription.created' || event.type === 'customer.subscription.updated') {
    await handleSubscriptionUpdate(event.data.object);
    res.json({ received: true });
  } else if (event.type === 'invoice.payment_succeeded') {
    await handleInvoicePaymentSucceeded(event.data.object);
    res.json({ received: true });
  } else if (event.type === 'invoice.payment_failed') {
    await handleInvoicePaymentFailed(event.data.object);
    res.json({ received: true });
  } else if (event.type === 'customer.subscription.deleted') {
    await handleSubscriptionDeleted(event.data.object);
    res.json({ received: true });
  } else if (event.type === 'payment_intent.succeeded') {
    console.log('Payment succeeded:', event.data.object.id);
    res.json({ received: true });
  } else {
    console.log(`Unhandled event type: ${event.type}`);
    res.json({ received: true });
  }
});

// Handle subscription creation
const handleSubscriptionCreated = async (session, paymentMethod, ipAddress) => {
  try {
    const stripe = getStripe();
    if (!stripe || !session.subscription) return;

    const stripeSubscription = await stripe.subscriptions.retrieve(session.subscription);
    const customer = await stripe.customers.retrieve(stripeSubscription.customer);
    
    // Parse items from metadata
    const items = JSON.parse(session.metadata?.items || '[]');
    if (items.length === 0) return;

    const item = items[0];
    const purchaseDate = new Date(); // Today's date when subscription is created
    const purchaseDay = purchaseDate.getDate(); // Day of month (1-31)
    
    // Calculate due date (same day next month)
    const dueDate = new Date(purchaseDate);
    dueDate.setMonth(dueDate.getMonth() + 1);
    dueDate.setDate(purchaseDay); // Set to same day of month
    
    // Calculate billing date (7 days before due date)
    const billingDate = new Date(dueDate);
    billingDate.setDate(billingDate.getDate() - 7);

    // Normalize email to lowercase for consistency
    const userEmail = (customer.email || session.customer_email || '').toLowerCase().trim();
    
    // Create subscription record
    const subscription = await Subscription.create({
      userEmail: userEmail,
      product: item.id,
      amount: item.price,
      ipAddress: ipAddress || session.metadata?.ipAddress,
      paymentMethod: paymentMethod,
      stripeSubscriptionId: stripeSubscription.id,
      stripeCustomerId: stripeSubscription.customer,
      currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
      currentPeriodEnd: dueDate, // Due date based on purchase date
      nextBillingDate: billingDate, // 7 days before due date
      purchaseDay: purchaseDay, // Store the day of month for future renewals
      status: 'active'
    });

    // Generate initial license
    const licenseResult = await generateLicense(item.id, subscription._id.toString(), ipAddress || session.metadata?.ipAddress);
    
    if (licenseResult.success) {
      subscription.licenseKey = licenseResult.licenseKey;
      if (licenseResult.license) {
        subscription.licenseId = licenseResult.license._id;
      }
      await subscription.save();

      // Send license email
      await sendLicenseEmail(
        subscription.userEmail,
        licenseResult.licenseKey,
        subscription.product,
        subscription.amount,
        subscription.ipAddress
      );

      console.log(`✅ Subscription created and license generated: ${subscription._id}`);
    }
  } catch (error) {
    console.error('Error handling subscription creation:', error);
  }
};

// Handle subscription update
const handleSubscriptionUpdate = async (stripeSubscription) => {
  try {
    const subscription = await Subscription.findOne({
      stripeSubscriptionId: stripeSubscription.id
    });

    if (!subscription) return;

    subscription.currentPeriodStart = new Date(stripeSubscription.current_period_start * 1000);
    subscription.currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
    
    const nextBillingDate = new Date(stripeSubscription.current_period_end * 1000);
    nextBillingDate.setDate(3);
    subscription.nextBillingDate = nextBillingDate;

    if (stripeSubscription.status === 'active') {
      subscription.status = 'active';
      subscription.cancelAtPeriodEnd = stripeSubscription.cancel_at_period_end || false;
    } else if (stripeSubscription.status === 'past_due') {
      subscription.status = 'past_due';
    } else if (stripeSubscription.status === 'canceled') {
      subscription.status = 'expired';
      subscription.canceledAt = new Date();
    }

    // Reset reminder flags for new billing period
    if (stripeSubscription.status === 'active') {
      subscription.reminder7DaysSent = false;
      subscription.reminder3DaysSent = false;
      subscription.reminder1DaySent = false;
    }

    await subscription.save();
    console.log(`✅ Subscription updated: ${subscription._id}`);
  } catch (error) {
    console.error('Error handling subscription update:', error);
  }
};

// Handle successful invoice payment (renewal)
const handleInvoicePaymentSucceeded = async (invoice) => {
  try {
    if (!invoice.subscription) return; // Not a subscription invoice

    const subscription = await Subscription.findOne({
      stripeSubscriptionId: invoice.subscription
    });

    if (!subscription) return;

    // Renew license
    const licenseResult = await generateLicense(
      subscription.product,
      subscription._id.toString(),
      subscription.ipAddress
    );

    if (licenseResult.success) {
      subscription.licenseKey = licenseResult.licenseKey;
      
      if (subscription.licenseId) {
        const license = await License.findById(subscription.licenseId);
        if (license) {
          license.licenseKey = licenseResult.licenseKey;
          license.status = 'active';
          await license.save();
        }
      }

      // Update dates based on purchase day
      const now = new Date();
      subscription.currentPeriodStart = now;
      
      // Calculate next due date based on purchase day
      const purchaseDay = subscription.purchaseDay || 10;
      const nextMonth = now.getMonth() + 1;
      const nextYear = nextMonth > 11 ? now.getFullYear() + 1 : now.getFullYear();
      const actualNextMonth = nextMonth > 11 ? 0 : nextMonth;
      
      // Set due date to same day of next month
      const nextDueDate = new Date(nextYear, actualNextMonth, purchaseDay);
      
      // Handle edge case: if purchase day is 31 and next month has fewer days
      if (nextDueDate.getDate() !== purchaseDay) {
        nextDueDate.setDate(0); // Use last day of month
      }
      
      subscription.currentPeriodEnd = nextDueDate;
      
      // Calculate billing date (7 days before due date)
      const nextBillingDate = new Date(nextDueDate);
      nextBillingDate.setDate(nextBillingDate.getDate() - 7);
      subscription.nextBillingDate = nextBillingDate;
      
      // Reset reminders
      subscription.reminder7DaysSent = false;
      subscription.reminder3DaysSent = false;
      subscription.reminder1DaySent = false;
      subscription.status = 'active';
      
      await subscription.save();

      // Send renewal confirmation
      await sendLicenseEmail(
        subscription.userEmail,
        licenseResult.licenseKey,
        subscription.product,
        subscription.amount,
        subscription.ipAddress
      );

      console.log(`✅ Subscription renewed: ${subscription._id}`);
    }
  } catch (error) {
    console.error('Error handling invoice payment succeeded:', error);
  }
};

// Handle failed invoice payment
const handleInvoicePaymentFailed = async (invoice) => {
  try {
    if (!invoice.subscription) return;

    const subscription = await Subscription.findOne({
      stripeSubscriptionId: invoice.subscription
    });

    if (!subscription) return;

    subscription.status = 'past_due';
    await subscription.save();

    console.log(`⚠️ Subscription payment failed: ${subscription._id}`);
  } catch (error) {
    console.error('Error handling invoice payment failed:', error);
  }
};

// Handle subscription deletion
const handleSubscriptionDeleted = async (stripeSubscription) => {
  try {
    const subscription = await Subscription.findOne({
      stripeSubscriptionId: stripeSubscription.id
    });

    if (!subscription) return;

    subscription.status = 'expired';
    subscription.canceledAt = new Date();

    // Suspend license
    if (subscription.licenseId) {
      const license = await License.findById(subscription.licenseId);
      if (license) {
        license.status = 'suspended';
        await license.save();
      }
    }

    await subscription.save();
    console.log(`❌ Subscription cancelled: ${subscription._id}`);
  } catch (error) {
    console.error('Error handling subscription deletion:', error);
  }
};

export default router;

