# Fix: Multiple Webhooks and Trailing Slash Issue

## Issues Found

### Issue 1: Trailing Slash in VITE_API_URL ❌

Your `VITE_API_URL` in Azure Static Web App has a trailing slash:
```
https://licensepal-fbf3e6c2g7c6fyah.canadacentral-01.azurewebsites.net/
```

**Problem:** This can cause API requests to have double slashes like:
- `https://...azurewebsites.net//api/products` ❌
- Instead of: `https://...azurewebsites.net/api/products` ✅

**Solution:** Remove the trailing slash in Azure Portal.

### Issue 2: Two Webhooks Configured ⚠️

You mentioned you created **two webhooks** in Stripe Dashboard. This can cause issues:

**Problems:**
- Stripe sends the same event to BOTH webhooks
- Both webhooks try to process the same payment
- Can cause duplicate processing attempts
- Even with idempotency checks, this creates unnecessary load and confusion

**Good News:** Your code has idempotency checks, so duplicates should be prevented, but it's still not ideal.

## How to Fix

### Step 1: Fix VITE_API_URL (Remove Trailing Slash)

1. **Go to Azure Portal:**
   - Navigate to your Static Web App: `cpanelforlessstaticwebapp`
   - Click **"Configuration"** → **"Environment variables"**

2. **Edit VITE_API_URL:**
   - Find `VITE_API_URL` in the list
   - Click on it to edit
   - **Current value:** `https://licensepal-fbf3e6c2g7c6fyah.canadacentral-01.azurewebsites.net/`
   - **Change to:** `https://licensepal-fbf3e6c2g7c6fyah.canadacentral-01.azurewebsites.net` (remove the `/` at the end)
   - Click **"OK"** or **"Save"**

3. **Redeploy:**
   - After saving, Azure will automatically redeploy
   - Or manually trigger a redeploy from GitHub Actions

### Step 2: Remove Duplicate Webhook

1. **Go to Stripe Dashboard:**
   - Visit [dashboard.stripe.com](https://dashboard.stripe.com)
   - Make sure you're in the correct mode (Test or Live)
   - Click **"Developers"** → **"Webhooks"**

2. **Identify the Correct Webhook:**
   - You should see two webhook endpoints
   - Check which one has the correct URL:
     ```
     https://licensepal-fbf3e6c2g7c6fyah.canadacentral-01.azurewebsites.net/api/webhook
     ```
   - Make sure it has the correct events selected:
     - ✅ `checkout.session.completed`
     - ✅ `invoice.payment_succeeded`
     - ✅ `customer.subscription.created`
     - ✅ `customer.subscription.updated`
     - ✅ `invoice.payment_failed`
     - ✅ `customer.subscription.deleted`

3. **Delete the Wrong Webhook:**
   - Click on the webhook that's NOT the correct one
   - Click **"Delete endpoint"** or **"Remove"**
   - Confirm deletion

4. **Keep Only One Webhook:**
   - You should have ONLY ONE webhook endpoint
   - It should point to: `https://licensepal-fbf3e6c2g7c6fyah.canadacentral-01.azurewebsites.net/api/webhook`
   - Make sure it has all the required events

### Step 3: Verify Configuration

After fixing both issues:

1. **Check Azure Environment Variables:**
   - `VITE_API_URL` = `https://licensepal-fbf3e6c2g7c6fyah.canadacentral-01.azurewebsites.net` (no trailing slash)
   - `VITE_STRIPE_PUBLISHABLE_KEY` = Your Stripe key

2. **Check Stripe Webhooks:**
   - Only ONE webhook endpoint exists
   - URL: `https://licensepal-fbf3e6c2g7c6fyah.canadacentral-01.azurewebsites.net/api/webhook`
   - All required events are selected

3. **Test:**
   - Make a test purchase
   - Check Azure logs - should see webhook received
   - Check Stripe Dashboard - event should show "Succeeded"
   - Order should change from "pending" to "completed"

## Why This Matters

### Trailing Slash Issue:
- Can cause API requests to fail
- Creates inconsistent URLs
- Some APIs don't handle double slashes well

### Multiple Webhooks Issue:
- **Wasteful:** Stripe sends events to both endpoints
- **Confusing:** Hard to debug which webhook processed what
- **Potential Race Conditions:** Both webhooks might try to process simultaneously
- **Logs Confusion:** Hard to track which webhook is working

## Current Protection

Your code already has idempotency checks:
- Checks if subscription already exists
- Checks if orders are already completed
- Skips duplicate processing

But it's still better to have only ONE webhook to avoid:
- Unnecessary API calls
- Confusion in logs
- Potential edge cases

## After Fixing

Once you've:
1. ✅ Removed trailing slash from `VITE_API_URL`
2. ✅ Deleted duplicate webhook
3. ✅ Redeployed the frontend

Your production site should:
- ✅ Make API calls to the correct backend URL
- ✅ Receive webhooks only once per event
- ✅ Process payments correctly
- ✅ Generate licenses automatically

## Quick Checklist

- [ ] `VITE_API_URL` in Azure has NO trailing slash
- [ ] Only ONE webhook in Stripe Dashboard
- [ ] Webhook URL is correct: `https://licensepal-fbf3e6c2g7c6fyah.canadacentral-01.azurewebsites.net/api/webhook`
- [ ] All required events are selected in the webhook
- [ ] Frontend redeployed after fixing `VITE_API_URL`
- [ ] Test purchase works correctly

