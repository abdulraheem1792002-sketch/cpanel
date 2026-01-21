import express from 'express';
import Stripe from 'stripe';
import Order from '../models/Order.js';
import Subscription from '../models/Subscription.js';
import License from '../models/License.js';
import { generateLicense } from '../services/cpanelService.js';
import { sendMultipleLicensesEmail } from '../services/emailService.js';
import { getProductName } from '../utils/productUtils.js';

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
      // All purchases are subscriptions - handle them uniformly
      await handleSubscriptionCheckout(session);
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

// Handle subscription checkout - creates licenses for all items
const handleSubscriptionCheckout = async (session) => {
  try {
    const stripe = getStripe();
    if (!stripe) return;

    const userEmail = (session.metadata?.userEmail || session.customer_email || '').toLowerCase().trim();
    
    // IDEMPOTENCY CHECK: Check if we've already processed this checkout session
    const existingSubscription = await Subscription.findOne({
      stripeSubscriptionId: session.subscription,
      userEmail: userEmail
    });

    // Also check by session ID in orders to prevent duplicate processing
    const completedOrders = await Order.find({
      stripeSessionId: session.id,
      paymentStatus: 'completed'
    });

    // If already processed, check if email was sent
    if (existingSubscription || completedOrders.length > 0) {
      console.log(`⚠️  Checkout session ${session.id} already processed. Checking if email was sent...`);
      
      // Check if email was sent for any of the orders
      const ordersWithEmail = await Order.find({
        stripeSessionId: session.id,
        paymentStatus: 'completed',
        emailSent: true
      });

      if (ordersWithEmail.length > 0) {
        console.log(`✅ Email already sent for session ${session.id}. Skipping duplicate webhook.`);
        return;
      } else {
        console.log(`⚠️  Session processed but email NOT sent. Attempting to resend email from existing data...`);
        
        // Collect license information from existing subscriptions
        const existingSubscriptionsList = await Subscription.find({
          stripeSubscriptionId: session.subscription,
          userEmail: userEmail
        });

        const generatedLicenses = [];
        let totalAmount = 0;

        for (const subscription of existingSubscriptionsList) {
          if (subscription.licenseKey) {
            generatedLicenses.push({
              productId: subscription.product,
              productName: getProductName(subscription.product),
              licenseKey: subscription.licenseKey,
              ipAddress: subscription.ipAddress,
              price: subscription.amount || 0
            });
            totalAmount += subscription.amount || 0;
          }
        }

        // If we have licenses, send the email
        if (generatedLicenses.length > 0) {
          console.log(`📧 Resending license email to ${userEmail} with ${generatedLicenses.length} license(s)`);
          console.log(`📧 Generated licenses:`, JSON.stringify(generatedLicenses.map(l => ({ 
            productName: l.productName, 
            hasLicenseKey: !!l.licenseKey,
            ipAddress: l.ipAddress 
          })), null, 2));
          
          try {
            const emailResult = await sendMultipleLicensesEmail(
              userEmail,
              generatedLicenses,
              totalAmount
            );

            if (emailResult && emailResult.success) {
              console.log(`✅ Resent license email successfully: ${emailResult.messageId}`);
              
              // Update all orders to mark email as sent
              await Order.updateMany(
                { stripeSessionId: session.id },
                { 
                  emailSent: true, 
                  emailSentAt: new Date() 
                }
              );
            } else {
              console.error(`❌ Failed to resend license email:`, emailResult?.error || 'Unknown error');
            }
          } catch (emailError) {
            console.error('❌ Exception while resending license email:', emailError);
            console.error('❌ Error stack:', emailError.stack);
          }
        } else {
          console.error(`❌ No licenses found to resend email for session ${session.id}`);
        }
        
        return; // Don't process again, we just resent the email
      }
    }

    // Parse license details from metadata
    let licenseDetails = [];
    try {
      licenseDetails = JSON.parse(session.metadata?.licenseDetails || '[]');
    } catch (e) {
      console.error('Failed to parse licenseDetails from metadata:', e);
    }

    if (licenseDetails.length === 0) {
      console.log('No license details found in session metadata');
      // Fallback: try to get from orders
      const orders = await Order.find({ 
        stripeSessionId: session.id,
        paymentStatus: 'pending'
      }).sort({ licenseIndex: 1 });

      if (orders.length === 0) {
        console.log('No pending orders found for session:', session.id);
        return;
      }

      licenseDetails = orders.map(order => ({
        productId: order.product,
        productName: getProductName(order.product),
        price: order.amount,
        ipAddress: order.ipAddress
      }));
    }

    console.log(`📋 Processing ${licenseDetails.length} license(s) for ${userEmail}`);

    const purchaseDate = new Date();
    const purchaseDay = purchaseDate.getDate();
    
    // Calculate due date (same day next month)
    const dueDate = new Date(purchaseDate);
    dueDate.setMonth(dueDate.getMonth() + 1);
    
    // Handle edge case for months with fewer days
    if (dueDate.getDate() !== purchaseDay) {
      dueDate.setDate(0); // Use last day of month
    }
    
    // Calculate billing date (7 days before due date)
    const billingDate = new Date(dueDate);
    billingDate.setDate(billingDate.getDate() - 7);

    // Store all generated licenses for consolidated email
    const generatedLicenses = [];
    let totalAmount = 0;

    // Process each license
    for (let i = 0; i < licenseDetails.length; i++) {
      const license = licenseDetails[i];
      const productId = license.productId || license.id || 'admin';
      const ipAddress = license.ipAddress?.trim();

      if (!ipAddress) {
        console.error(`❌ No IP address for license ${i + 1}. Skipping.`);
        continue;
      }

      console.log(`📝 Processing license ${i + 1}: ${productId} - IP: ${ipAddress}`);

      // Create subscription record for this license
      const subscription = await Subscription.create({
        userEmail: userEmail,
        product: productId,
        amount: license.price || 0,
        ipAddress: ipAddress,
        paymentMethod: 'automatic',
        stripeSubscriptionId: session.subscription || null,
        stripeCustomerId: session.customer || null,
        currentPeriodStart: purchaseDate,
        currentPeriodEnd: dueDate,
        nextBillingDate: billingDate,
        purchaseDay: purchaseDay,
        status: 'active'
      });

      // Generate license key
      const licenseResult = await generateLicense(productId, subscription._id.toString(), ipAddress);
      
      if (licenseResult.success) {
        subscription.licenseKey = licenseResult.licenseKey;
        if (licenseResult.license) {
          subscription.licenseId = licenseResult.license._id;
        }
        await subscription.save();

        generatedLicenses.push({
          productId: productId,
          productName: getProductName(productId),
          licenseKey: licenseResult.licenseKey,
          ipAddress: ipAddress,
          price: license.price || 0
        });

        totalAmount += license.price || 0;

        console.log(`✅ License ${i + 1} generated: ${licenseResult.licenseKey}`);
      } else {
        console.error(`❌ Failed to generate license ${i + 1}:`, licenseResult.error);
      }

      // Update corresponding order if exists
      const order = await Order.findOne({
        stripeSessionId: session.id,
        ipAddress: ipAddress,
        paymentStatus: 'pending'
      });

      if (order) {
        order.paymentStatus = 'completed';
        order.stripePaymentIntentId = session.payment_intent;
        if (licenseResult.success) {
          order.licenseKey = licenseResult.licenseKey;
        }
        await order.save();
      }
    }

    // Send consolidated email with all licenses
    if (generatedLicenses.length > 0) {
      console.log(`📧 Sending consolidated email to ${userEmail} with ${generatedLicenses.length} license(s)`);
      console.log(`📧 Generated licenses:`, JSON.stringify(generatedLicenses.map(l => ({ 
        productName: l.productName, 
        hasLicenseKey: !!l.licenseKey,
        ipAddress: l.ipAddress 
      })), null, 2));
      
      try {
        const emailResult = await sendMultipleLicensesEmail(
          userEmail,
          generatedLicenses,
          totalAmount
        );

        if (emailResult && emailResult.success) {
          console.log(`✅ Consolidated email sent successfully: ${emailResult.messageId}`);
          
          // Update all orders to mark email as sent
          await Order.updateMany(
            { stripeSessionId: session.id },
            { 
              emailSent: true, 
              emailSentAt: new Date() 
            }
          );
        } else {
          console.error(`❌ Failed to send consolidated email:`, emailResult?.error || 'Unknown error');
          
          // Log all licenses for manual recovery
          console.log(`⚠️  IMPORTANT: Licenses generated but email failed. Manual recovery needed:`);
          generatedLicenses.forEach((lic, idx) => {
            console.log(`   License ${idx + 1}: ${lic.productName} - Key: ${lic.licenseKey} - IP: ${lic.ipAddress}`);
          });
          
          await Order.updateMany(
            { stripeSessionId: session.id },
            { 
              emailSent: false, 
              emailError: emailResult?.error || 'Unknown error' 
            }
          );
        }
      } catch (emailError) {
        console.error('❌ Exception while sending license email:', emailError);
        console.error('❌ Error stack:', emailError.stack);
        
        // Log all licenses for manual recovery
        console.log(`⚠️  IMPORTANT: Licenses generated but email exception occurred. Manual recovery needed:`);
        generatedLicenses.forEach((lic, idx) => {
          console.log(`   License ${idx + 1}: ${lic.productName} - Key: ${lic.licenseKey} - IP: ${lic.ipAddress}`);
        });
        
        await Order.updateMany(
          { stripeSessionId: session.id },
          { 
            emailSent: false, 
            emailError: emailError.message || 'Exception occurred' 
          }
        );
      }
    } else {
      console.warn(`⚠️  No licenses generated, skipping email send for session ${session.id}`);
    }

    console.log(`✅ Subscription checkout processed: ${generatedLicenses.length} license(s) created`);

  } catch (error) {
    console.error('Error handling subscription checkout:', error);
  }
};

// Handle subscription update
const handleSubscriptionUpdate = async (stripeSubscription) => {
  try {
    const stripe = getStripe();
    if (!stripe) {
      console.error('❌ Stripe not configured, cannot process subscription update');
      return;
    }

    // If period dates are missing, fetch the full subscription object from Stripe
    if (!stripeSubscription.current_period_start || !stripeSubscription.current_period_end) {
      console.log('⚠️ Subscription object missing period dates, fetching full subscription from Stripe:', {
        id: stripeSubscription.id,
        status: stripeSubscription.status,
        hasCurrentPeriodStart: !!stripeSubscription.current_period_start,
        hasCurrentPeriodEnd: !!stripeSubscription.current_period_end
      });
      
      try {
        // Retrieve the full subscription object from Stripe to get accurate billing dates
        const fullSubscription = await stripe.subscriptions.retrieve(stripeSubscription.id);
        console.log('✅ Retrieved full subscription from Stripe with period dates');
        
        // Use the full subscription object instead
        stripeSubscription = fullSubscription;
      } catch (retrieveError) {
        console.error('❌ Failed to retrieve subscription from Stripe:', retrieveError.message);
        // Continue with the original subscription object - dates might be set later
      }
    }

    // Find all subscriptions with this stripe subscription ID
    const subscriptions = await Subscription.find({
      stripeSubscriptionId: stripeSubscription.id
    });

    if (subscriptions.length === 0) {
      console.log(`⚠️  No subscriptions found for Stripe subscription: ${stripeSubscription.id}`);
      return;
    }

    for (const subscription of subscriptions) {
      // Don't update subscriptions that are already cancelled in our database
      // unless the Stripe subscription itself is cancelled
      // This prevents overwriting individual cancellations when multiple subscriptions share one Stripe subscription
      const isAlreadyCancelled = subscription.status === 'canceled' || subscription.status === 'expired' || subscription.canceledAt;
      
      if (isAlreadyCancelled && stripeSubscription.status !== 'canceled') {
        console.log(`ℹ️  Skipping update for subscription ${subscription._id} - already cancelled in database`);
        continue;
      }
      
      // Update dates if they exist and are valid
      if (stripeSubscription.current_period_start) {
        subscription.currentPeriodStart = new Date(stripeSubscription.current_period_start * 1000);
      }
      
      if (stripeSubscription.current_period_end) {
        subscription.currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
        
        // Calculate next billing date (7 days before period end)
        const nextBillingDate = new Date(stripeSubscription.current_period_end * 1000);
        nextBillingDate.setDate(nextBillingDate.getDate() - 7);
        subscription.nextBillingDate = nextBillingDate;
      }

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
    }
    
    console.log(`✅ Updated ${subscriptions.length} subscription(s) for Stripe subscription: ${stripeSubscription.id}`);
  } catch (error) {
    console.error('Error handling subscription update:', error);
  }
};

// Handle successful invoice payment (renewal)
// License key stays the SAME - only payment renews and subscription period extends
const handleInvoicePaymentSucceeded = async (invoice) => {
  try {
    if (!invoice.subscription) return; // Not a subscription invoice

    const stripe = getStripe();
    if (!stripe) {
      console.error('❌ Stripe not configured, cannot process invoice payment');
      return;
    }

    // Retrieve the full subscription object from Stripe to get accurate billing dates
    const stripeSubscription = await stripe.subscriptions.retrieve(invoice.subscription);

    // Find all subscriptions with this stripe subscription ID
    const subscriptions = await Subscription.find({
      stripeSubscriptionId: invoice.subscription
    });

    if (subscriptions.length === 0) {
      console.log(`⚠️  No subscriptions found for Stripe subscription: ${invoice.subscription}`);
      return;
    }

    const userEmail = subscriptions[0].userEmail;
    let totalAmount = 0;

    for (const subscription of subscriptions) {
      // Keep license active (same key, just extend the period)
      if (subscription.licenseId) {
        const license = await License.findById(subscription.licenseId);
        if (license) {
          license.status = 'active';
          await license.save();
        }
      }

      // Use Stripe's actual billing period dates (more accurate than recalculating)
      // Only update dates if they exist and are valid
      if (stripeSubscription.current_period_start) {
        subscription.currentPeriodStart = new Date(stripeSubscription.current_period_start * 1000);
      }
      
      if (stripeSubscription.current_period_end) {
        subscription.currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
        
        // Calculate next billing date (7 days before period ends)
        const nextBillingDate = new Date(stripeSubscription.current_period_end * 1000);
        nextBillingDate.setDate(nextBillingDate.getDate() - 7);
        subscription.nextBillingDate = nextBillingDate;
      }
      
      // Reset reminder flags for new billing period
      subscription.reminder7DaysSent = false;
      subscription.reminder3DaysSent = false;
      subscription.reminder1DaySent = false;
      subscription.status = 'active';
      
      await subscription.save();
      totalAmount += subscription.amount;
    }

    console.log(`✅ ${subscriptions.length} subscription(s) renewed for ${userEmail} - Total: $${totalAmount.toFixed(2)}`);
    console.log(`   Next billing date: ${subscriptions[0].nextBillingDate.toLocaleDateString()}`);
    // Note: License keys remain the same, no new email needed for renewal
    // Customer already has their license key from initial purchase
  } catch (error) {
    console.error('Error handling invoice payment succeeded:', error);
  }
};

// Handle failed invoice payment
const handleInvoicePaymentFailed = async (invoice) => {
  try {
    if (!invoice.subscription) return;

    const subscriptions = await Subscription.find({
      stripeSubscriptionId: invoice.subscription
    });

    for (const subscription of subscriptions) {
      subscription.status = 'past_due';
      await subscription.save();
    }

    console.log(`⚠️ Payment failed for ${subscriptions.length} subscription(s)`);
  } catch (error) {
    console.error('Error handling invoice payment failed:', error);
  }
};

// Handle subscription deletion
const handleSubscriptionDeleted = async (stripeSubscription) => {
  try {
    // Find all subscriptions with this Stripe subscription ID
    const subscriptions = await Subscription.find({
      stripeSubscriptionId: stripeSubscription.id
    });

    // Only cancel subscriptions that are not already cancelled/expired
    // This prevents re-cancelling subscriptions that were individually cancelled
    const activeSubscriptions = subscriptions.filter(sub => 
      sub.status === 'active' || sub.status === 'past_due'
    );

    for (const subscription of activeSubscriptions) {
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
    }

    console.log(`❌ ${activeSubscriptions.length} active subscription(s) cancelled from Stripe subscription ${stripeSubscription.id}`);
    if (subscriptions.length > activeSubscriptions.length) {
      console.log(`ℹ️  ${subscriptions.length - activeSubscriptions.length} subscription(s) were already cancelled`);
    }
  } catch (error) {
    console.error('Error handling subscription deletion:', error);
  }
};

export default router;
