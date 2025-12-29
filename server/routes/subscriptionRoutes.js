import express from 'express';
import Stripe from 'stripe';
import Subscription from '../models/Subscription.js';
import License from '../models/License.js';
import { generateLicense } from '../services/cpanelService.js';
import { sendLicenseEmail, sendRenewalReminderEmail, sendRenewalWarningEmail, sendCancellationWarningEmail } from '../services/emailService.js';

const router = express.Router();

// Lazy initialization function for Stripe
let stripeInstance = null;
let stripeInitialized = false;

const getStripe = () => {
  if (stripeInitialized) {
    return stripeInstance;
  }

  const stripeSecretKey = process.env.STRIPE_SECRET_KEY ? process.env.STRIPE_SECRET_KEY.trim() : null;
  const isStripeConfigured = stripeSecretKey && 
    stripeSecretKey !== 'sk_test_your_stripe_secret_key' && 
    stripeSecretKey !== '' &&
    stripeSecretKey.length > 0 &&
    (stripeSecretKey.startsWith('sk_test_') || stripeSecretKey.startsWith('sk_live_'));

  if (!isStripeConfigured) {
    console.warn('⚠️  Stripe secret key not configured.');
    stripeInstance = null;
  } else {
    stripeInstance = new Stripe(stripeSecretKey);
  }

  stripeInitialized = true;
  return stripeInstance;
};

// GET /api/subscription/:subscriptionId
// Get subscription details
router.get('/:subscriptionId', async (req, res) => {
  try {
    const subscription = await Subscription.findById(req.params.subscriptionId)
      .populate('licenseId');

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    res.json({
      success: true,
      subscription
    });
  } catch (error) {
    console.error('Get subscription error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving subscription',
      error: error.message
    });
  }
});

// GET /api/subscription/user/:email
// Get all subscriptions for a user
router.get('/user/:email', async (req, res) => {
  try {
    const subscriptions = await Subscription.find({
      userEmail: req.params.email,
      status: { $in: ['active', 'past_due'] }
    }).populate('licenseId').sort({ createdAt: -1 });

    res.json({
      success: true,
      subscriptions
    });
  } catch (error) {
    console.error('Get user subscriptions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving subscriptions',
      error: error.message
    });
  }
});

// POST /api/subscription/cancel/:subscriptionId
// Cancel a subscription
router.post('/cancel/:subscriptionId', async (req, res) => {
  try {
    const subscription = await Subscription.findById(req.params.subscriptionId);

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    const stripe = getStripe();
    if (stripe && subscription.stripeSubscriptionId) {
      // Cancel at period end for automatic payments
      if (subscription.paymentMethod === 'automatic') {
        await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
          cancel_at_period_end: true
        });
      }
    }

    subscription.cancelAtPeriodEnd = true;
    subscription.canceledAt = new Date();
    await subscription.save();

    res.json({
      success: true,
      message: 'Subscription will be canceled at the end of the current period',
      subscription
    });
  } catch (error) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({
      success: false,
      message: 'Error canceling subscription',
      error: error.message
    });
  }
});

// POST /api/subscription/reactivate/:subscriptionId
// Reactivate a canceled subscription
router.post('/reactivate/:subscriptionId', async (req, res) => {
  try {
    const subscription = await Subscription.findById(req.params.subscriptionId);

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    const stripe = getStripe();
    
    // Handle different cancellation states
    if (subscription.status === 'cancelled') {
      // For fully cancelled subscriptions, we need to create a new Stripe subscription
      if (stripe && subscription.stripeCustomerId) {
        try {
          // Get the price ID based on product type
          const priceId = subscription.product === 'admin' 
            ? process.env.STRIPE_ADMIN_PRICE_ID 
            : process.env.STRIPE_PRO_PRICE_ID;

          if (!priceId) {
            return res.status(400).json({
              success: false,
              message: 'Price configuration not found. Please contact support.'
            });
          }

          // Create a new subscription in Stripe
          const newStripeSubscription = await stripe.subscriptions.create({
            customer: subscription.stripeCustomerId,
            items: [{ price: priceId }],
            metadata: {
              subscriptionId: subscription._id.toString(),
              ipAddress: subscription.ipAddress,
              product: subscription.product
            }
          });

          // Update our subscription record
          subscription.stripeSubscriptionId = newStripeSubscription.id;
          subscription.status = 'active';
          subscription.cancelAtPeriodEnd = false;
          subscription.canceledAt = null;
          subscription.currentPeriodStart = new Date(newStripeSubscription.current_period_start * 1000);
          subscription.currentPeriodEnd = new Date(newStripeSubscription.current_period_end * 1000);
          subscription.nextBillingDate = new Date(newStripeSubscription.current_period_end * 1000);
          
          // Reactivate the associated license if exists
          if (subscription.licenseId) {
            await License.findByIdAndUpdate(subscription.licenseId, { status: 'active' });
          }

          await subscription.save();

          return res.json({
            success: true,
            message: 'Subscription has been reactivated. Your license is now active.',
            subscription
          });
        } catch (stripeError) {
          console.error('Stripe reactivation error:', stripeError);
          return res.status(400).json({
            success: false,
            message: stripeError.message || 'Failed to reactivate subscription with payment provider. Please try again or contact support.'
          });
        }
      } else {
        // No Stripe, just reactivate in our database
        subscription.status = 'active';
        subscription.cancelAtPeriodEnd = false;
        subscription.canceledAt = null;
        
        // Set new billing period
        const now = new Date();
        subscription.currentPeriodStart = now;
        subscription.currentPeriodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        subscription.nextBillingDate = subscription.currentPeriodEnd;
        
        // Reactivate the associated license if exists
        if (subscription.licenseId) {
          await License.findByIdAndUpdate(subscription.licenseId, { status: 'active' });
        }

        await subscription.save();

        return res.json({
          success: true,
          message: 'Subscription reactivated',
          subscription
        });
      }
    } else if (subscription.cancelAtPeriodEnd) {
      // Subscription is set to cancel at period end but not yet cancelled
      if (stripe && subscription.stripeSubscriptionId) {
        await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
          cancel_at_period_end: false
        });
      }

      subscription.cancelAtPeriodEnd = false;
      subscription.canceledAt = null;
      await subscription.save();

      return res.json({
        success: true,
        message: 'Subscription reactivated. It will continue to renew automatically.',
        subscription
      });
    } else {
      return res.status(400).json({
        success: false,
        message: 'Subscription is already active'
      });
    }
  } catch (error) {
    console.error('Reactivate subscription error:', error);
    res.status(500).json({
      success: false,
      message: 'Error reactivating subscription',
      error: error.message
    });
  }
});

// POST /api/subscription/update-payment-method/:subscriptionId
// Update payment method preference (automatic/manual)
router.post('/update-payment-method/:subscriptionId', async (req, res) => {
  try {
    const { paymentMethod } = req.body;

    if (!paymentMethod || !['automatic', 'manual'].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Payment method must be "automatic" or "manual"'
      });
    }

    const subscription = await Subscription.findById(req.params.subscriptionId);

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    subscription.paymentMethod = paymentMethod;
    await subscription.save();

    res.json({
      success: true,
      message: 'Payment method updated',
      subscription
    });
  } catch (error) {
    console.error('Update payment method error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating payment method',
      error: error.message
    });
  }
});

export default router;

