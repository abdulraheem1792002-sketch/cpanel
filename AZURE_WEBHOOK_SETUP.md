# Azure Webhook Setup Guide

## The Problem

Your orders are showing "pending payment" because **Stripe is not calling your webhook endpoint**. 

Looking at your logs:
- ✅ Checkout session is created: `cs_test_a1fc7YGniCHsgpZCVw0FoA11w1CuqGoySYUSn13r6eHxA76RRspYFkx8DX`
- ❌ No webhook received: Missing `📥 Webhook received` log message
- ❌ Orders remain in "pending" status

## Root Cause

The webhook endpoint URL in Stripe Dashboard is either:
1. **Not configured** - No webhook endpoint exists
2. **Wrong URL** - Points to wrong server or missing `/api/webhook` path
3. **Wrong environment** - Using test mode webhook secret in production or vice versa

## Solution: Configure Stripe Webhook

### Step 1: Get Your Backend URL

Your Azure App Service URL is:
```
https://licensepal-fbf3e6c2g7c6fyah.canadacentral-01.azurewebsites.net
```

**Important:** Make sure this URL is accessible. Test it:
```
https://licensepal-fbf3e6c2g7c6fyah.canadacentral-01.azurewebsites.net/api/health
```

Should return: `{"status":"OK","message":"Cpanelforless API is running"}`

### Step 2: Configure Webhook in Stripe Dashboard

1. **Go to Stripe Dashboard:**
   - Visit [dashboard.stripe.com](https://dashboard.stripe.com)
   - Make sure you're in **Test mode** (toggle in top right) if using test keys
   - Or **Live mode** if using live keys

2. **Navigate to Webhooks:**
   - Click **"Developers"** in the left sidebar
   - Click **"Webhooks"**

3. **Add or Edit Webhook Endpoint:**
   - If no endpoint exists: Click **"+ Add endpoint"**
   - If endpoint exists: Click on it, then click **"Edit"** or **"Update endpoint"**

4. **Set the Endpoint URL:**
   ```
   https://licensepal-fbf3e6c2g7c6fyah.canadacentral-01.azurewebsites.net/api/webhook
   ```
   
   **CRITICAL:** Must include `/api/webhook` at the end!

5. **Select Events to Send:**
   Click **"Select events"** and choose:
   - ✅ `checkout.session.completed` (REQUIRED - processes payments)
   - ✅ `customer.subscription.created`
   - ✅ `customer.subscription.updated`
   - ✅ `invoice.payment_succeeded` (for renewals)
   - ✅ `invoice.payment_failed`
   - ✅ `customer.subscription.deleted`

6. **Save the Endpoint**

### Step 3: Copy Webhook Signing Secret

1. After creating/updating the endpoint, click on it
2. Find **"Signing secret"** section
3. Click **"Reveal"** or **"Click to reveal"**
4. Copy the secret (starts with `whsec_`)
   - Example: `whsec_abc123xyz789...`

### Step 4: Add Webhook Secret to Azure

1. **Go to Azure Portal:**
   - Navigate to your App Service: `licensepal-fbf3e6c2g7c6fyah` (or `cpanel`)
   - Click **"Configuration"** in the left sidebar
   - Click **"Application settings"** tab

2. **Add Environment Variable:**
   - Click **"+ New application setting"**
   - **Name**: `STRIPE_WEBHOOK_SECRET`
   - **Value**: Paste the webhook secret you copied (starts with `whsec_`)
   - Click **"OK"**

3. **Save Configuration:**
   - Click **"Save"** at the top
   - This will restart your app service

### Step 5: Verify Webhook Endpoint is Accessible

Test the webhook endpoint:
```
https://licensepal-fbf3e6c2g7c6fyah.canadacentral-01.azurewebsites.net/api/webhook
```

Should return JSON:
```json
{
  "message": "Webhook endpoint is accessible",
  "status": "OK",
  "endpoint": "/api/webhook",
  "method": "POST",
  "note": "Stripe will send POST requests to this endpoint",
  "webhookSecretConfigured": true,
  "stripeConfigured": true
}
```

### Step 6: Test the Webhook

1. **Make a test payment:**
   - Go to your frontend
   - Add a product to cart
   - Complete checkout with test card: `4242 4242 4242 4242`

2. **Check Azure Logs:**
   You should see:
   ```
   📥 Webhook received
   ✅ Webhook signature verified successfully
   📨 Processing webhook event: checkout.session.completed
   💳 Checkout session completed: cs_test_...
   📋 Processing 1 license(s) for user@example.com
   ✅ License 1 generated: LICENSE_KEY_HERE
   📧 Sending consolidated email...
   ✅ Subscription checkout processed: 1 license(s) created
   ```

3. **Check Stripe Dashboard:**
   - Go to **Developers** → **Webhooks**
   - Click on your endpoint
   - Check **"Events"** tab
   - Events should show as **"Succeeded"** (green) not **"Failed"** (red)

## Troubleshooting

### Issue: Webhook still not received

**Check 1: Verify URL in Stripe Dashboard**
- Make sure URL is: `https://licensepal-fbf3e6c2g7c6fyah.canadacentral-01.azurewebsites.net/api/webhook`
- Must include `/api/webhook` at the end
- Must use `https://` not `http://`

**Check 2: Verify Webhook Secret**
- In Azure Portal → Configuration → Application settings
- Make sure `STRIPE_WEBHOOK_SECRET` is set
- Value should start with `whsec_`
- Make sure it matches the secret in Stripe Dashboard

**Check 3: Check Stripe Dashboard Events**
- Go to Stripe Dashboard → Developers → Webhooks
- Click on your endpoint
- Check the **"Events"** tab
- Look for recent events - do they show errors?
- If events show "Failed", click on them to see error details

**Check 4: Test Mode vs Live Mode**
- If using `sk_test_` keys, webhook must be in **Test mode**
- If using `sk_live_` keys, webhook must be in **Live mode**
- Test and Live modes have DIFFERENT webhook secrets

### Issue: "Webhook signature verification failed"

**Solution:**
1. Copy the webhook secret again from Stripe Dashboard
2. Update `STRIPE_WEBHOOK_SECRET` in Azure Configuration
3. Save and restart the app service
4. Make sure there are no extra spaces in the secret

### Issue: "No webhook secret configured"

**Solution:**
- Add `STRIPE_WEBHOOK_SECRET` to Azure App Service Configuration
- Value must start with `whsec_`
- Save and restart the app service

## Quick Checklist

- [ ] Webhook endpoint URL in Stripe: `https://licensepal-fbf3e6c2g7c6fyah.canadacentral-01.azurewebsites.net/api/webhook`
- [ ] Webhook events selected: `checkout.session.completed` (and others)
- [ ] `STRIPE_WEBHOOK_SECRET` added to Azure Configuration
- [ ] Webhook secret matches the one in Stripe Dashboard
- [ ] Test mode/Live mode matches your Stripe keys
- [ ] App service restarted after adding environment variable
- [ ] Test payment completed
- [ ] Checked Azure logs for `📥 Webhook received`
- [ ] Checked Stripe Dashboard - events show "Succeeded"

## After Fixing

Once configured correctly, you should see:
- ✅ Orders automatically change from "pending" to "completed"
- ✅ License keys generated automatically
- ✅ Email sent to customer with license key
- ✅ Subscriptions created in database

The webhook processes payments automatically - no manual intervention needed!

