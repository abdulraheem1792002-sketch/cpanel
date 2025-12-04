# Subscription System - Quick Start Guide

## What Was Implemented

✅ **Monthly subscription system** with automatic and manual payment options
✅ **Automatic charging** 7 days before due date (3rd of month)
✅ **Email reminders** at 7 days, 3 days, and 1 day before renewal
✅ **License renewal** on successful payment
✅ **Payment failure handling** with status tracking
✅ **Subscription management** (cancel, reactivate, update payment method)

## Installation

1. **Install new dependency:**
```bash
cd server
npm install node-cron
```

2. **Update your `.env` file** (no new variables needed, existing ones work)

3. **Restart your server:**
```bash
npm run dev
```

## How It Works

### Billing Schedule
- **Due Date**: 10th of each month
- **Charging Date**: 3rd of each month (7 days before due date)
- **Reminders Sent**: 7 days, 3 days, and 1 day before due date

### Payment Methods

**Automatic Payment:**
- Customer's card is charged automatically on the 3rd
- License renewed immediately upon successful payment
- Customer receives confirmation email

**Manual Payment:**
- Customer receives payment request emails
- Must pay manually before the 10th
- License renewed when payment is received

## Frontend Changes Needed

### 1. Update Checkout Form

Add payment method selection and subscription checkbox:

```jsx
// In your checkout component
const [paymentMethod, setPaymentMethod] = useState('automatic');
const [isSubscription, setIsSubscription] = useState(true);

// Add to your form
<div>
  <label>Payment Method:</label>
  <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
    <option value="automatic">Automatic Payment (Recommended)</option>
    <option value="manual">Manual Payment</option>
  </select>
</div>

<div>
  <label>
    <input 
      type="checkbox" 
      checked={isSubscription} 
      onChange={(e) => setIsSubscription(e.target.checked)}
    />
    Monthly Subscription
  </label>
</div>

// Update your checkout API call
const response = await fetch('/api/create-checkout-session', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    items: cartItems,
    userEmail: email,
    ipAddress: ipAddress,
    paymentMethod: paymentMethod,
    isSubscription: isSubscription
  })
});
```

### 2. Create Subscription Management Page

Create a new page at `/subscriptions` to show:
- Active subscriptions
- Next billing date
- Payment method
- Cancel/reactivate options

## Testing

### Test Subscription Creation

1. Go to checkout
2. Select "Automatic Payment" and check "Monthly Subscription"
3. Complete payment with test card: `4242 4242 4242 4242`
4. Check database for subscription record
5. Verify license key email received

### Test Renewal Reminders

The cron job runs:
- **Daily at 2 AM UTC** - Full renewal check
- **Every hour** - Quick check for immediate needs

To test manually, you can:
1. Create a subscription
2. Manually set `nextBillingDate` in database to 7, 3, or 1 day from now
3. Wait for cron job or trigger manually (requires code modification)

### Test Stripe Webhooks

Configure webhook in Stripe Dashboard:
- **URL**: `https://your-ngrok-url.ngrok-free.app/api/webhook`
- **Events**: 
  - `checkout.session.completed`
  - `customer.subscription.created`
  - `customer.subscription.updated`
  - `invoice.payment_succeeded`
  - `invoice.payment_failed`
  - `customer.subscription.deleted`

## API Endpoints

### Get User Subscriptions
```
GET /api/subscription/user/:email
```

### Cancel Subscription
```
POST /api/subscription/cancel/:subscriptionId
```

### Reactivate Subscription
```
POST /api/subscription/reactivate/:subscriptionId
```

### Update Payment Method
```
POST /api/subscription/update-payment-method/:subscriptionId
Body: { "paymentMethod": "automatic" | "manual" }
```

## Important Notes

1. **Due Date is Always 10th**: The system is configured for 10th of each month
2. **Charging is 7 Days Before**: Automatic payments charge on the 3rd
3. **Cron Jobs Run Automatically**: No manual intervention needed
4. **Webhooks Required**: Stripe webhooks must be configured for renewals
5. **Email Service Required**: Reminders won't send if email not configured

## Troubleshooting

### Subscriptions Not Creating
- Check webhook is receiving `checkout.session.completed`
- Verify `isSubscription: true` in request
- Check server logs

### Reminders Not Sending
- Verify cron jobs are running (check server logs)
- Check email service is configured
- Verify `nextBillingDate` is set correctly

### Renewals Not Processing
- Check Stripe webhook for `invoice.payment_succeeded`
- Verify subscription status in database
- Check license generation service

## Next Steps

1. ✅ Install `node-cron` dependency
2. ✅ Update frontend checkout form
3. ✅ Create subscription management page
4. ✅ Configure Stripe webhooks
5. ✅ Test subscription creation
6. ✅ Monitor cron jobs and webhooks

For detailed documentation, see [SUBSCRIPTION_SYSTEM.md](./SUBSCRIPTION_SYSTEM.md)

