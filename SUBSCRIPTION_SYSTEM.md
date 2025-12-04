# Monthly Subscription System Documentation

## Overview

The subscription system enables monthly license renewals with automatic or manual payment options. The system automatically:
- Charges customers 7 days before the due date (on the 3rd of each month)
- Sends reminder emails at 7 days, 3 days, and 1 day before renewal
- Renews licenses automatically for successful payments
- Handles payment failures and cancellations

## Key Features

### 1. Payment Methods

- **Automatic Payment**: Customer's card is charged automatically 7 days before the due date
- **Manual Payment**: Customer receives reminders and must pay manually before the due date

### 2. Renewal Schedule

- **Due Date**: 10th of each month
- **Charging Date**: 3rd of each month (7 days before due date)
- **Reminder Emails**:
  - 7 days before (3rd of month) - Initial reminder
  - 3 days before (7th of month) - Warning reminder
  - 1 day before (9th of month) - Final cancellation warning

### 3. Email Reminders

The system sends different emails based on payment method:

**For Automatic Payments:**
- 7 days before: Notification that payment will be charged
- 3 days before: Reminder about upcoming charge
- 1 day before: Warning if payment method has issues

**For Manual Payments:**
- 7 days before: Payment request with amount due
- 3 days before: Urgent payment reminder
- 1 day before: Final warning that subscription will be cancelled

## Database Models

### Subscription Model

```javascript
{
  userEmail: String,
  product: 'admin' | 'pro',
  amount: Number,
  licenseKey: String,
  licenseId: ObjectId,
  ipAddress: String,
  paymentMethod: 'automatic' | 'manual',
  status: 'active' | 'past_due' | 'canceled' | 'expired',
  stripeSubscriptionId: String,
  stripeCustomerId: String,
  currentPeriodStart: Date,
  currentPeriodEnd: Date,
  nextBillingDate: Date,
  reminder7DaysSent: Boolean,
  reminder3DaysSent: Boolean,
  reminder1DaySent: Boolean,
  canceledAt: Date,
  cancelAtPeriodEnd: Boolean
}
```

## API Endpoints

### Create Subscription (Checkout)

**POST** `/api/create-checkout-session`

Request body:
```json
{
  "items": [{
    "id": "admin",
    "name": "Admin License",
    "price": 29.99,
    "quantity": 1
  }],
  "userEmail": "customer@example.com",
  "ipAddress": "192.168.1.1",
  "paymentMethod": "automatic",  // or "manual"
  "isSubscription": true
}
```

### Get Subscription

**GET** `/api/subscription/:subscriptionId`

Returns subscription details with license information.

### Get User Subscriptions

**GET** `/api/subscription/user/:email`

Returns all active subscriptions for a user.

### Cancel Subscription

**POST** `/api/subscription/cancel/:subscriptionId`

Cancels subscription at the end of the current billing period.

### Reactivate Subscription

**POST** `/api/subscription/reactivate/:subscriptionId`

Reactivates a previously cancelled subscription.

### Update Payment Method

**POST** `/api/subscription/update-payment-method/:subscriptionId`

Request body:
```json
{
  "paymentMethod": "automatic"  // or "manual"
}
```

## Stripe Webhook Events

The system handles the following Stripe webhook events:

1. **checkout.session.completed** - Initial subscription creation
2. **customer.subscription.created** - Subscription created
3. **customer.subscription.updated** - Subscription updated
4. **invoice.payment_succeeded** - Successful renewal payment
5. **invoice.payment_failed** - Failed payment
6. **customer.subscription.deleted** - Subscription cancelled

### Webhook Configuration

In Stripe Dashboard, configure webhook endpoint:
- **URL**: `https://your-domain.com/api/webhook`
- **Events to send**:
  - `checkout.session.completed`
  - `customer.subscription.created`
  - `customer.subscription.updated`
  - `invoice.payment_succeeded`
  - `invoice.payment_failed`
  - `customer.subscription.deleted`

## Cron Jobs

The system runs two scheduled tasks:

1. **Daily Check (2 AM UTC)**: 
   - Checks all subscriptions for renewals
   - Sends reminder emails
   - Cancels expired subscriptions

2. **Hourly Check**: 
   - Checks for subscriptions needing immediate attention
   - Sends time-sensitive reminders

## Renewal Process

### Automatic Payment Flow

1. **7 Days Before (3rd of month)**:
   - Stripe automatically charges the customer's card
   - System sends confirmation email
   - License is renewed immediately

2. **If Payment Succeeds**:
   - New license key generated
   - Subscription dates updated
   - Reminder flags reset
   - Confirmation email sent

3. **If Payment Fails**:
   - Subscription marked as `past_due`
   - Customer receives payment failure notification
   - Reminders continue until payment or cancellation

### Manual Payment Flow

1. **7 Days Before (3rd of month)**:
   - System sends payment request email
   - Customer must pay manually via payment link

2. **3 Days Before (7th of month)**:
   - Urgent payment reminder sent

3. **1 Day Before (9th of month)**:
   - Final cancellation warning sent

4. **On Due Date (10th of month)**:
   - If payment received: License renewed
   - If payment not received: Subscription cancelled

## Email Templates

### 1. Renewal Reminder (7 Days)
- Subject: "Your cPanel License Renewal - 7 Days Remaining"
- Content: Payment request or automatic charge notification

### 2. Renewal Warning (3 Days)
- Subject: "⚠️ Important: Your License Renews in 3 Days"
- Content: Urgent reminder with payment link

### 3. Cancellation Warning (1 Day)
- Subject: "🚨 URGENT: Your License Will Be Cancelled Tomorrow"
- Content: Final warning with immediate action required

## Testing

### Test Subscription Creation

1. Create checkout session with `isSubscription: true`
2. Complete payment with Stripe test card: `4242 4242 4242 4242`
3. Verify subscription created in database
4. Check license key generated and email sent

### Test Renewal Reminders

1. Manually set `nextBillingDate` to 7, 3, or 1 day from today
2. Run renewal check: `checkRenewals()`
3. Verify appropriate email sent
4. Check reminder flags updated

### Test Automatic Renewal

1. Create subscription with automatic payment
2. Wait for Stripe to process renewal (or use Stripe CLI to trigger)
3. Verify webhook received and processed
4. Check new license key generated

## Environment Variables

Required environment variables:

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
EMAIL_USER=your-email@domain.com
EMAIL_PASS=your-password
EMAIL_HOST=smtp.office365.com
EMAIL_PORT=587
MONGO_URI=mongodb://...
FRONTEND_URL=http://localhost:5173
```

## Troubleshooting

### Subscription Not Created

- Check webhook is receiving `checkout.session.completed` events
- Verify `isSubscription: true` in checkout request
- Check server logs for errors

### Renewal Reminders Not Sent

- Verify cron jobs are running
- Check `nextBillingDate` is set correctly
- Ensure email service is configured
- Check reminder flags in database

### Automatic Payment Not Charging

- Verify Stripe subscription is active
- Check payment method is attached to customer
- Review Stripe Dashboard for payment attempts
- Check webhook logs for `invoice.payment_succeeded` events

### License Not Renewing

- Check subscription status in database
- Verify webhook is processing `invoice.payment_succeeded`
- Check license generation service is working
- Review server logs for errors

## Frontend Integration

### Checkout Form

Add payment method selection:

```jsx
<select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
  <option value="automatic">Automatic Payment (Recommended)</option>
  <option value="manual">Manual Payment</option>
</select>

<input 
  type="checkbox" 
  checked={isSubscription} 
  onChange={(e) => setIsSubscription(e.target.checked)}
/>
<label>Monthly Subscription</label>
```

### Subscription Management Page

Create a page to:
- Display active subscriptions
- Show next billing date
- Allow cancellation
- Update payment method
- View license keys

## Best Practices

1. **Always set due date to 10th of month** for consistency
2. **Charge 7 days before** to allow time for payment processing
3. **Send reminders at 7, 3, and 1 days** before due date
4. **Handle payment failures gracefully** with retry logic
5. **Suspend licenses** when subscriptions expire
6. **Log all renewal activities** for debugging
7. **Test webhook events** using Stripe CLI or test mode

## Support

For issues or questions:
1. Check server logs for detailed error messages
2. Review Stripe Dashboard for payment status
3. Verify webhook events are being received
4. Check database for subscription status
5. Test email service configuration

