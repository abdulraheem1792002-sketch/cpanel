import express from 'express';
import Stripe from 'stripe';
import PDFDocument from 'pdfkit';
import Subscription from '../models/Subscription.js';
import License from '../models/License.js';
import User from '../models/User.js';
import { generateLicense, expireLicense, reactivateLicenseInManage2 } from '../services/cpanelService.js';
import { sendLicenseEmail, sendRenewalReminderEmail, sendRenewalWarningEmail, sendCancellationWarningEmail } from '../services/emailService.js';
import { getProductName } from '../utils/productUtils.js';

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

    // Check if there are other active subscriptions sharing the same Stripe subscription ID
    // This prevents cancelling all subscriptions when multiple licenses share one Stripe subscription
    let shouldCancelStripeSubscription = false;
    let shouldRemoveStripeItem = false;
    let stripeSubscriptionItemId = null;
    
    if (subscription.stripeSubscriptionId) {
      const otherActiveSubscriptions = await Subscription.find({
        stripeSubscriptionId: subscription.stripeSubscriptionId,
        _id: { $ne: subscription._id },
        status: { $in: ['active', 'past_due'] },
        canceledAt: null
      });

      // Only cancel the entire Stripe subscription if this is the last active subscription
      shouldCancelStripeSubscription = otherActiveSubscriptions.length === 0;
      // If there are other active subscriptions, we need to remove just this item
      shouldRemoveStripeItem = otherActiveSubscriptions.length > 0;
      
      console.log(`📋 Cancelling subscription ${subscription._id}. Other active subscriptions with same Stripe ID: ${otherActiveSubscriptions.length}`);
    }

    const stripe = getStripe();
    
    // Handle Stripe subscription updates
    if (stripe && subscription.stripeSubscriptionId) {
      if (shouldRemoveStripeItem) {
        // Remove this specific subscription item from Stripe subscription
        try {
          // Retrieve the subscription to get its items
          const stripeSubscription = await stripe.subscriptions.retrieve(subscription.stripeSubscriptionId);
          
          // Find the subscription item that matches this subscription
          // Match by IP address in metadata or by amount/product
          const matchingItem = stripeSubscription.items.data.find(item => {
            // Try to match by IP address in product metadata
            if (item.price.product && typeof item.price.product === 'object') {
              const productMetadata = item.price.product.metadata || {};
              if (productMetadata.ip_address === subscription.ipAddress) {
                return true;
              }
            }
            // Fallback: match by amount (convert to cents)
            const itemAmount = item.price.unit_amount / 100;
            return Math.abs(itemAmount - subscription.amount) < 0.01;
          });
          
          if (matchingItem) {
            // Remove this subscription item
            await stripe.subscriptionItems.del(matchingItem.id);
            console.log(`✅ Removed subscription item ${matchingItem.id} from Stripe subscription ${subscription.stripeSubscriptionId}`);
            stripeSubscriptionItemId = matchingItem.id;
          } else {
            console.warn(`⚠️  Could not find matching subscription item for subscription ${subscription._id}. IP: ${subscription.ipAddress}, Amount: ${subscription.amount}`);
          }
        } catch (stripeError) {
          console.error('❌ Error removing subscription item from Stripe:', stripeError);
          // Continue with cancellation even if Stripe update fails
        }
      } else if (shouldCancelStripeSubscription && subscription.paymentMethod === 'automatic') {
        // Cancel the entire subscription at period end (last active subscription)
        try {
          await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
            cancel_at_period_end: true
          });
          console.log(`✅ Updated Stripe subscription ${subscription.stripeSubscriptionId} to cancel at period end`);
        } catch (stripeError) {
          console.error('❌ Error updating Stripe subscription:', stripeError);
          // Continue with cancellation even if Stripe update fails
        }
      }
    }

    subscription.canceledAt = new Date();
    
    // Expire license in Manage2 portal if license key exists
    let manage2Expired = false;
    if (subscription.licenseKey && subscription.ipAddress) {
      try {
        const expireResult = await expireLicense(subscription.licenseKey, subscription.ipAddress);
        if (expireResult.success) {
          console.log(`✅ License ${subscription.licenseKey} expired in Manage2`);
          manage2Expired = true;
          // If Manage2 expiration succeeded, mark subscription as cancelled immediately
          subscription.status = 'canceled';
          subscription.cancelAtPeriodEnd = false; // Already cancelled, not waiting for period end
        } else {
          console.warn(`⚠️  Failed to expire license in Manage2: ${expireResult.error}`);
          // If Manage2 expiration failed, set to cancel at period end
          subscription.cancelAtPeriodEnd = true;
          // Log the error for admin review
          console.error(`❌ Manage2 expiration failed for license ${subscription.licenseKey}: ${expireResult.error}`);
        }
      } catch (error) {
        console.error('❌ Error expiring license in Manage2:', error);
        // If error occurred, set to cancel at period end
        subscription.cancelAtPeriodEnd = true;
      }
    } else {
      // No license key, just set to cancel at period end
      subscription.cancelAtPeriodEnd = true;
    }
    
    // Suspend license in database
    if (subscription.licenseId) {
      await License.findByIdAndUpdate(subscription.licenseId, { status: 'suspended' });
    }
    
    await subscription.save();

    const message = manage2Expired 
      ? 'Subscription cancelled. License has been expired in Manage2 portal.'
      : shouldCancelStripeSubscription
        ? 'Subscription will be canceled at the end of the current period. Note: License expiration in Manage2 failed - please check manually.'
        : 'Subscription cancelled. Your other subscriptions will continue to renew automatically.';

    res.json({
      success: true,
      message,
      subscription,
      manage2Expired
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
    
    // Handle different cancellation states (canceled or expired)
    if (subscription.status === 'canceled' || subscription.status === 'expired') {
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
          // Stripe will automatically create an invoice and charge the customer's default payment method
          const newStripeSubscription = await stripe.subscriptions.create({
            customer: subscription.stripeCustomerId,
            items: [{ price: priceId }],
            metadata: {
              subscriptionId: subscription._id.toString(),
              ipAddress: subscription.ipAddress,
              product: subscription.product
            },
            // Expand invoice to check payment status immediately
            expand: ['latest_invoice.payment_intent']
          });

          // Verify payment was collected
          // When a subscription is created, Stripe automatically creates and attempts to pay the invoice
          const invoiceId = newStripeSubscription.latest_invoice;
          let paymentSuccessful = false;
          
          if (invoiceId) {
            // If invoiceId is a string, retrieve the full invoice object
            const invoice = typeof invoiceId === 'string' 
              ? await stripe.invoices.retrieve(invoiceId, { expand: ['payment_intent'] })
              : invoiceId;
            
            if (invoice.status === 'paid') {
              paymentSuccessful = true;
              console.log(`✅ Payment collected immediately: $${(invoice.amount_paid / 100).toFixed(2)}`);
            } else if (invoice.payment_intent) {
              const paymentIntent = typeof invoice.payment_intent === 'string'
                ? await stripe.paymentIntents.retrieve(invoice.payment_intent)
                : invoice.payment_intent;
              
              if (paymentIntent.status === 'succeeded') {
                paymentSuccessful = true;
                console.log(`✅ Payment succeeded: $${(paymentIntent.amount / 100).toFixed(2)}`);
              } else if (paymentIntent.status === 'requires_payment_method') {
                throw new Error('Payment method required. Please update your payment method in your account settings.');
              } else if (paymentIntent.status === 'requires_action') {
                throw new Error('Payment requires authentication. Please complete the payment authentication.');
              } else {
                throw new Error(`Payment failed with status: ${paymentIntent.status}. Please update your payment method.`);
              }
            } else if (invoice.status === 'open') {
              // Invoice is open but not paid yet - try to pay it
              try {
                const paidInvoice = await stripe.invoices.pay(invoice.id);
                if (paidInvoice.status === 'paid') {
                  paymentSuccessful = true;
                  console.log(`✅ Invoice paid successfully: $${(paidInvoice.amount_paid / 100).toFixed(2)}`);
                }
              } catch (payError) {
                throw new Error(`Failed to process payment: ${payError.message}. Please update your payment method.`);
              }
            } else {
              throw new Error(`Payment failed: Invoice status is ${invoice.status}. Please update your payment method.`);
            }
          }

          if (!paymentSuccessful) {
            // If payment failed, cancel the subscription we just created
            await stripe.subscriptions.cancel(newStripeSubscription.id);
            throw new Error('Payment could not be processed. Please update your payment method and try again.');
          }

          // Update our subscription record
          subscription.stripeSubscriptionId = newStripeSubscription.id;
          subscription.status = 'active';
          subscription.cancelAtPeriodEnd = false;
          subscription.canceledAt = null;
          subscription.currentPeriodStart = new Date(newStripeSubscription.current_period_start * 1000);
          subscription.currentPeriodEnd = new Date(newStripeSubscription.current_period_end * 1000);
          subscription.nextBillingDate = new Date(newStripeSubscription.current_period_end * 1000);
          
          // Reactivate license in Manage2 portal
          if (subscription.licenseKey) {
            try {
              const reactivateResult = await reactivateLicenseInManage2(subscription.licenseKey);
              if (reactivateResult.success) {
                console.log(`✅ License ${subscription.licenseKey} reactivated in Manage2`);
              } else {
                console.warn(`⚠️  Failed to reactivate license in Manage2: ${reactivateResult.error}`);
                // Continue with reactivation even if Manage2 API fails
              }
            } catch (error) {
              console.error('❌ Error reactivating license in Manage2:', error);
              // Continue with reactivation even if Manage2 API fails
            }
          } else {
            console.warn('⚠️  No license key found for subscription, cannot reactivate in Manage2');
          }
          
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
      
      // Reactivate license in Manage2 if license key exists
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

// GET /api/subscription/invoice/:subscriptionId/download
// Download invoice as PDF
router.get('/invoice/:subscriptionId/download', async (req, res) => {
  try {
    const subscription = await Subscription.findById(req.params.subscriptionId)
      .populate('licenseId');

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    // Get user information
    const user = await User.findOne({ email: subscription.userEmail });

    // Get Stripe payment information if available
    let stripeTransactions = [];
    const stripe = getStripe();
    if (stripe && subscription.stripeSubscriptionId) {
      try {
        // Get all invoices for this subscription
        const invoices = await stripe.invoices.list({
          subscription: subscription.stripeSubscriptionId,
          limit: 100
        });

        // Process each invoice to get payment information
        for (const invoice of invoices.data) {
          if (invoice.status === 'paid' && invoice.charge) {
            try {
              const charge = await stripe.charges.retrieve(invoice.charge);
              stripeTransactions.push({
                date: new Date(charge.created * 1000),
                gateway: 'Stripe',
                transactionId: charge.id,
                amount: charge.amount / 100
              });
            } catch (chargeError) {
              // If charge retrieval fails, use invoice data
              if (invoice.amount_paid) {
                stripeTransactions.push({
                  date: new Date(invoice.created * 1000),
                  gateway: 'Stripe',
                  transactionId: invoice.charge || invoice.id,
                  amount: invoice.amount_paid / 100
                });
              }
            }
          }
        }

        // Sort transactions by date (newest first)
        stripeTransactions.sort((a, b) => b.date - a.date);
      } catch (stripeError) {
        console.log('Could not fetch Stripe invoice data:', stripeError.message);
      }
    }

    // Create PDF document
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    
    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="invoice-${subscription._id}.pdf"`);
    
    // Pipe PDF to response
    doc.pipe(res);

    // Company Information
    const companyName = process.env.COMPANY_NAME || 'LicensePal Limited';
    const companyAddressRaw = process.env.COMPANY_ADDRESS || '1 Osterley Crescent|Isleworth, Middlesex, TW7 5LF|United Kingdom';
    const companyAddress = companyAddressRaw.split('|').join('\n'); // Support | as line separator
    const companyVAT = process.env.COMPANY_VAT || 'GB994225785';
    const companyEmail = process.env.COMPANY_EMAIL || 'info@licensepal.co';

    // Calculate sequential invoice number based on subscription creation order
    // Count all subscriptions created before this one + 1
    const subscriptionCount = await Subscription.countDocuments({
      createdAt: { $lte: subscription.createdAt }
    });
    const invoiceNumber = subscriptionCount.toString().padStart(6, '0');
    const invoiceDate = new Date(subscription.createdAt);
    const dueDate = new Date(invoiceDate);
    dueDate.setDate(dueDate.getDate() + 7); // 7 days from invoice date

    // Determine invoice status - always show red banner for both PAID and UNPAID
    const isPaid = subscription.status === 'active' && !subscription.cancelAtPeriodEnd && stripeTransactions.length > 0;
    const invoiceStatus = isPaid ? 'PAID' : 'UNPAID';

    // Header with logo area (left) and status banner (right)
    const startY = 50;
    doc.y = startY;

    // Logo/Company name on left
    doc.fontSize(16)
       .fillColor('#333333')
       .text('licensepal', 50, startY);

    // Status banner on right (diagonal red banner)
    const bannerWidth = 120;
    const bannerHeight = 40;
    const bannerX = doc.page.width - bannerWidth - 50;
    const bannerY = startY - 10;
    
    // Draw diagonal banner
    doc.save()
       .translate(bannerX, bannerY)
       .rotate(-15)
       .rect(0, 0, bannerWidth, bannerHeight)
       .fillColor('#DC2626') // Red color
       .fill()
       .restore();
    
    // Status text on banner
    doc.fontSize(12)
       .fillColor('#FFFFFF')
       .text(invoiceStatus, bannerX + 20, bannerY + 12, { align: 'center', width: bannerWidth - 40 });

    doc.y = startY + 30;

    // Company details (Billed From) - without address
    doc.fontSize(10)
       .fillColor('#333333')
       .text('Billed From:', 50, doc.y, { continued: false });
    
    doc.y += 15;
    doc.text(companyName, 50, doc.y);
    doc.y += 12;
    doc.text(`VAT Number: ${companyVAT}`, 50, doc.y);
    doc.y += 20;

    // Invoice details (right side)
    const rightX = doc.page.width - 200;
    doc.fontSize(18)
       .fillColor('#333333')
       .text(`Invoice #${invoiceNumber}`, rightX, startY + 30, { width: 150 });
    
    doc.y = startY + 55;
    doc.fontSize(10)
       .text(`Invoice Date: ${invoiceDate.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}`, rightX, doc.y, { width: 150 });
    doc.y += 12;
    doc.text(`Due Date: ${dueDate.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}`, rightX, doc.y, { width: 150 });
    doc.y += 25;

    // Invoiced To section - without address
    doc.fontSize(10)
       .fillColor('#333333')
       .text('Invoiced To:', 50, doc.y, { continued: false });
    
    doc.y += 15;
    const customerName = user?.name || subscription.userEmail.split('@')[0];
    const customerCompany = process.env.CUSTOMER_COMPANY || customerName;
    doc.text(customerCompany, 50, doc.y);
    doc.y += 12;
    doc.text(subscription.userEmail, 50, doc.y);
    doc.y += 20;

    // Line Items Table
    const tableTop = doc.y;
    const tableLeft = 50;
    const tableWidth = doc.page.width - 100;
    const col1Width = tableWidth * 0.7; // Description column
    const col2Width = tableWidth * 0.3; // Total column

    // Table header
    doc.fontSize(10)
       .fillColor('#333333')
       .text('Description', tableLeft, tableTop, { width: col1Width })
       .text('Total', tableLeft + col1Width, tableTop, { width: col2Width, align: 'right' });
    
    doc.y += 2;
    doc.moveTo(tableLeft, doc.y).lineTo(tableLeft + tableWidth, doc.y).stroke();
    doc.y += 10;

    // Line item
    const productName = getProductName(subscription.product);
    const periodStart = new Date(subscription.currentPeriodStart).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const periodEnd = new Date(subscription.currentPeriodEnd).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
    
    const lineItemDescription = `${productName} - ${subscription.ipAddress} (${periodStart} - ${periodEnd})\nMax Accounts: 5\nExtended Lifecycle Support (ELS): No`;
    
    doc.fontSize(9)
       .fillColor('#666666')
       .text(lineItemDescription, tableLeft, doc.y, { width: col1Width, lineGap: 3 });
    
    const lineItemHeight = doc.heightOfString(lineItemDescription, { width: col1Width, lineGap: 3 });
    doc.text(`$${subscription.amount.toFixed(2)} USD`, tableLeft + col1Width, doc.y, { width: col2Width, align: 'right' });
    
    doc.y += lineItemHeight + 10;

    // Summary section
    const summaryTop = doc.y;
    doc.moveTo(tableLeft, summaryTop).lineTo(tableLeft + tableWidth, summaryTop).stroke();
    doc.y += 10;

    const subTotal = subscription.amount;
    const credit = 0.00;
    const total = subTotal - credit;

    doc.fontSize(9)
       .fillColor('#333333')
       .text('Sub Total:', tableLeft + col1Width, doc.y, { width: col2Width, align: 'right' });
    doc.text(`$${subTotal.toFixed(2)} USD`, tableLeft + col1Width, doc.y + 1, { width: col2Width, align: 'right' });
    doc.y += 12;

    doc.text('Credit:', tableLeft + col1Width, doc.y, { width: col2Width, align: 'right' });
    doc.text(`$${credit.toFixed(2)} USD`, tableLeft + col1Width, doc.y + 1, { width: col2Width, align: 'right' });
    doc.y += 12;

    doc.fontSize(10)
       .fillColor('#333333')
       .text('Total:', tableLeft + col1Width, doc.y, { width: col2Width, align: 'right' });
    doc.fontSize(11)
       .text(`$${total.toFixed(2)} USD`, tableLeft + col1Width, doc.y + 1, { width: col2Width, align: 'right' });
    doc.y += 25;

    // Transactions section
    doc.fontSize(10)
       .fillColor('#333333')
       .text('Transactions', 50, doc.y, { continued: false });
    doc.y += 15;

    // Transaction table header
    const transTableTop = doc.y;
    const transCol1Width = tableWidth * 0.25; // Date
    const transCol2Width = tableWidth * 0.25; // Gateway
    const transCol3Width = tableWidth * 0.3; // Transaction ID
    const transCol4Width = tableWidth * 0.2; // Amount

    doc.fontSize(9)
       .fillColor('#333333')
       .text('Transaction Date', tableLeft, transTableTop, { width: transCol1Width })
       .text('Gateway', tableLeft + transCol1Width, transTableTop, { width: transCol2Width })
       .text('Transaction ID', tableLeft + transCol1Width + transCol2Width, transTableTop, { width: transCol3Width })
       .text('Amount', tableLeft + transCol1Width + transCol2Width + transCol3Width, transTableTop, { width: transCol4Width, align: 'right' });
    
    doc.y += 2;
    doc.moveTo(tableLeft, doc.y).lineTo(tableLeft + tableWidth, doc.y).stroke();
    doc.y += 10;

    // Transaction rows
    if (stripeTransactions.length > 0) {
      stripeTransactions.forEach(trans => {
        doc.fontSize(9)
           .fillColor('#666666')
           .text(trans.date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }), tableLeft, doc.y, { width: transCol1Width })
           .text(trans.gateway, tableLeft + transCol1Width, doc.y, { width: transCol2Width })
           .text(trans.transactionId, tableLeft + transCol1Width + transCol2Width, doc.y, { width: transCol3Width })
           .text(`$${trans.amount.toFixed(2)} USD`, tableLeft + transCol1Width + transCol2Width + transCol3Width, doc.y, { width: transCol4Width, align: 'right' });
        doc.y += 12;
      });
    } else {
      doc.fontSize(9)
         .fillColor('#999999')
         .text('No Related Transactions Found', tableLeft, doc.y, { width: tableWidth });
      doc.y += 12;
    }

    doc.y += 10;
    doc.moveTo(tableLeft, doc.y).lineTo(tableLeft + tableWidth, doc.y).stroke();
    doc.y += 10;

    // Balance
    const balance = total - (stripeTransactions.reduce((sum, t) => sum + t.amount, 0));
    doc.fontSize(9)
       .fillColor('#333333')
       .text('Balance:', tableLeft + col1Width, doc.y, { width: col2Width, align: 'right' });
    doc.fontSize(10)
       .text(`$${balance.toFixed(2)} USD`, tableLeft + col1Width, doc.y + 1, { width: col2Width, align: 'right' });
    doc.y += 30;

    // Footer
    const footerY = doc.page.height - 50;
    doc.fontSize(8)
       .fillColor('#999999')
       .text(`PDF Generated on ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}`, 50, footerY, { align: 'center', width: doc.page.width - 100 });

    // Finalize PDF
    doc.end();
  } catch (error) {
    console.error('Invoice download error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating invoice',
      error: error.message
    });
  }
});

export default router;

