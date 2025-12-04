import Subscription from '../models/Subscription.js';
import License from '../models/License.js';
import { generateLicense } from './cpanelService.js';
import { sendLicenseEmail, sendRenewalReminderEmail, sendRenewalWarningEmail, sendCancellationWarningEmail } from './emailService.js';
import Stripe from 'stripe';

/**
 * Get Stripe instance
 */
const getStripe = () => {
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY ? process.env.STRIPE_SECRET_KEY.trim() : null;
  const isStripeConfigured = stripeSecretKey && 
    stripeSecretKey !== 'sk_test_your_stripe_secret_key' && 
    stripeSecretKey !== '' &&
    stripeSecretKey.length > 0 &&
    (stripeSecretKey.startsWith('sk_test_') || stripeSecretKey.startsWith('sk_live_'));

  if (!isStripeConfigured) {
    return null;
  }
  return new Stripe(stripeSecretKey);
};

/**
 * Check subscriptions and send renewal reminders
 * This should be run daily via cron job
 */
export const checkRenewals = async () => {
  console.log('🔄 Checking subscriptions for renewals...');
  
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Find active subscriptions
    const subscriptions = await Subscription.find({
      status: 'active',
      cancelAtPeriodEnd: false
    });

    console.log(`Found ${subscriptions.length} active subscriptions to check`);

    for (const subscription of subscriptions) {
      const nextBillingDate = new Date(subscription.nextBillingDate);
      nextBillingDate.setHours(0, 0, 0, 0);
      
      const daysUntilRenewal = Math.ceil((nextBillingDate - today) / (1000 * 60 * 60 * 24));

      // 7 days before renewal - send reminder
      if (daysUntilRenewal === 7 && !subscription.reminder7DaysSent) {
        console.log(`📧 Sending 7-day reminder for subscription ${subscription._id}`);
        
        // For automatic payments, charge 7 days before
        if (subscription.paymentMethod === 'automatic' && subscription.stripeSubscriptionId) {
          await processAutomaticRenewal(subscription);
        } else {
          // For manual payments, send reminder email
          await sendRenewalReminderEmail(
            subscription.userEmail,
            subscription.product,
            subscription.nextBillingDate,
            subscription.amount,
            subscription.paymentMethod
          );
        }
        
        subscription.reminder7DaysSent = true;
        await subscription.save();
      }
      
      // 3 days before renewal - send warning
      if (daysUntilRenewal === 3 && !subscription.reminder3DaysSent) {
        console.log(`📧 Sending 3-day warning for subscription ${subscription._id}`);
        
        await sendRenewalWarningEmail(
          subscription.userEmail,
          subscription.product,
          subscription.nextBillingDate,
          subscription.amount,
          subscription.paymentMethod
        );
        
        subscription.reminder3DaysSent = true;
        await subscription.save();
      }
      
      // 1 day before renewal - send cancellation warning
      if (daysUntilRenewal === 1 && !subscription.reminder1DaySent) {
        console.log(`📧 Sending 1-day cancellation warning for subscription ${subscription._id}`);
        
        await sendCancellationWarningEmail(
          subscription.userEmail,
          subscription.product,
          subscription.nextBillingDate,
          subscription.amount,
          subscription.paymentMethod
        );
        
        subscription.reminder1DaySent = true;
        await subscription.save();
      }
      
      // On renewal date - process renewal
      if (daysUntilRenewal === 0) {
        console.log(`🔄 Processing renewal for subscription ${subscription._id}`);
        await processRenewal(subscription);
      }
    }

    console.log('✅ Renewal check completed');
  } catch (error) {
    console.error('❌ Error checking renewals:', error);
  }
};

/**
 * Process automatic renewal (charge 7 days before due date)
 */
const processAutomaticRenewal = async (subscription) => {
  const stripe = getStripe();
  
  if (!stripe || !subscription.stripeSubscriptionId) {
    console.error(`❌ Cannot process automatic renewal: Stripe not configured or no subscription ID`);
    return;
  }

  try {
    // Stripe handles automatic renewals, but we can send a reminder
    await sendRenewalReminderEmail(
      subscription.userEmail,
      subscription.product,
      subscription.nextBillingDate,
      subscription.amount,
      'automatic'
    );
    
    console.log(`✅ Automatic renewal reminder sent for subscription ${subscription._id}`);
  } catch (error) {
    console.error(`❌ Error processing automatic renewal:`, error);
  }
};

/**
 * Process subscription renewal
 */
const processRenewal = async (subscription) => {
  try {
    // Check if payment was successful (for automatic) or manual payment completed
    const stripe = getStripe();
    
    if (subscription.paymentMethod === 'automatic' && stripe && subscription.stripeSubscriptionId) {
      // Check Stripe subscription status
      const stripeSubscription = await stripe.subscriptions.retrieve(subscription.stripeSubscriptionId);
      
      if (stripeSubscription.status === 'active') {
        // Payment successful, renew license
        await renewLicense(subscription);
      } else if (stripeSubscription.status === 'past_due') {
        // Payment failed, mark as past_due
        subscription.status = 'past_due';
        await subscription.save();
        console.log(`⚠️ Subscription ${subscription._id} is past due`);
      } else {
        // Subscription cancelled or expired
        subscription.status = 'expired';
        await subscription.save();
        console.log(`❌ Subscription ${subscription._id} expired or cancelled`);
      }
    } else {
      // Manual payment - check if payment was made
      // For now, we'll mark as past_due if no payment received
      // In production, you'd check for a payment record
      subscription.status = 'past_due';
      await subscription.save();
      console.log(`⚠️ Manual payment subscription ${subscription._id} - payment status unknown`);
    }
  } catch (error) {
    console.error(`❌ Error processing renewal for subscription ${subscription._id}:`, error);
  }
};

/**
 * Renew a license (generate new license key)
 */
const renewLicense = async (subscription) => {
  try {
    console.log(`🔄 Renewing license for subscription ${subscription._id}`);
    
    // Generate new license
    const licenseResult = await generateLicense(
      subscription.product,
      subscription._id.toString(),
      subscription.ipAddress
    );

    if (licenseResult.success) {
      // Update subscription with new license
      subscription.licenseKey = licenseResult.licenseKey;
      
      // Update license record if exists
      if (subscription.licenseId) {
        const license = await License.findById(subscription.licenseId);
        if (license) {
          license.licenseKey = licenseResult.licenseKey;
          license.status = 'active';
          await license.save();
        }
      }
      
      // Update subscription dates for next month based on purchase day
      const now = new Date();
      subscription.currentPeriodStart = now;
      
      // Calculate next due date based on purchase day
      const purchaseDay = subscription.purchaseDay || 10; // Default to 10th if not set
      const nextMonth = now.getMonth() + 1;
      const nextYear = nextMonth > 11 ? now.getFullYear() + 1 : now.getFullYear();
      const actualNextMonth = nextMonth > 11 ? 0 : nextMonth;
      
      // Set due date to same day of next month
      const nextDueDate = new Date(nextYear, actualNextMonth, purchaseDay);
      
      // Handle edge case: if purchase day is 31 and next month has fewer days
      if (nextDueDate.getDate() !== purchaseDay) {
        // Use last day of month
        nextDueDate.setDate(0); // Goes to last day of previous month
      }
      
      subscription.currentPeriodEnd = nextDueDate;
      
      // Calculate billing date (7 days before due date)
      const nextBillingDate = new Date(nextDueDate);
      nextBillingDate.setDate(nextBillingDate.getDate() - 7);
      subscription.nextBillingDate = nextBillingDate;
      
      // Reset reminder flags
      subscription.reminder7DaysSent = false;
      subscription.reminder3DaysSent = false;
      subscription.reminder1DaySent = false;
      subscription.status = 'active';
      
      await subscription.save();
      
      // Send renewal confirmation email
      await sendLicenseEmail(
        subscription.userEmail,
        licenseResult.licenseKey,
        subscription.product,
        subscription.amount,
        subscription.ipAddress
      );
      
      console.log(`✅ License renewed successfully for subscription ${subscription._id}`);
    } else {
      console.error(`❌ Failed to generate license for subscription ${subscription._id}`);
    }
  } catch (error) {
    console.error(`❌ Error renewing license:`, error);
  }
};

/**
 * Cancel expired subscriptions
 */
export const cancelExpiredSubscriptions = async () => {
  console.log('🔄 Checking for expired subscriptions...');
  
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Find subscriptions that are past due and past their renewal date
    const expiredSubscriptions = await Subscription.find({
      status: { $in: ['active', 'past_due'] },
      nextBillingDate: { $lt: today }
    });

    for (const subscription of expiredSubscriptions) {
      // If still past due after renewal date, cancel
      if (subscription.status === 'past_due') {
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
        console.log(`❌ Subscription ${subscription._id} expired and cancelled`);
      }
    }

    console.log('✅ Expired subscription check completed');
  } catch (error) {
    console.error('❌ Error cancelling expired subscriptions:', error);
  }
};

