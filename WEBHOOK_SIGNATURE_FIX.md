# Fixing Webhook Signature Verification Error

## The Problem

You're seeing this error:
```
Webhook signature verification failed: No signatures found matching the expected signature for payload.
```

This means:
- ✅ Webhook is being received by your server
- ❌ Signature verification is failing
- ❌ Webhook events are NOT being processed
- ❌ Orders are NOT being completed
- ❌ Emails are NOT being sent

## Root Causes

### 1. Wrong Webhook Secret

**Most Common Issue!**

The `STRIPE_WEBHOOK_SECRET` in your `.env` doesn't match the secret in Stripe Dashboard.

**How to Fix:**
1. Go to [Stripe Dashboard](https://dashboard.stripe.com) → Developers → Webhooks
2. Click on your webhook endpoint
3. Click "Reveal" or "Click to reveal" next to "Signing secret"
4. Copy the secret (starts with `whsec_`)
5. Update your `server/.env` file:
   ```env
   STRIPE_WEBHOOK_SECRET=whsec_your_actual_secret_here
   ```
6. **Restart your server**

**Important:**
- Test mode and Live mode have DIFFERENT webhook secrets
- Make sure you're using the correct one for your environment
- If you create a new webhook endpoint, you get a NEW secret

---

### 2. Webhook Endpoint URL Mismatch

The webhook URL in Stripe Dashboard doesn't match where your server is actually running.

**For Local Development:**
- If using ngrok: `https://your-ngrok-url.ngrok-free.app/api/webhook`
- If using Stripe CLI: The secret from `stripe listen` command

**For Production:**
- Your actual backend URL: `https://your-backend-url.com/api/webhook`

**How to Fix:**
1. Check your webhook endpoint URL in Stripe Dashboard
2. Make sure it matches where your server is running
3. If using ngrok, update the URL every time you restart ngrok (unless you have a paid plan)

---

### 3. Raw Body Being Modified

If you're using ngrok or a proxy, the raw body might be modified, causing signature verification to fail.

**How to Fix:**
- The code has been updated to handle this better
- Make sure you're using the latest version of the webhook handler
- If using ngrok, make sure you're using the HTTPS URL (not HTTP)

---

### 4. Test vs Live Mode Mismatch

Using a test mode webhook secret with live mode payments (or vice versa).

**How to Fix:**
- Make sure you're in the correct mode in Stripe Dashboard (toggle in top right)
- Use the webhook secret that matches your current mode
- Test mode secrets start with `whsec_test_` (sometimes)
- Live mode secrets start with `whsec_live_` (sometimes)

---

## How to Fix

### Step 1: Verify Your Webhook Secret

1. **Check your current secret:**
   ```bash
   # In server directory
   Get-Content .env | Select-String "STRIPE_WEBHOOK"
   ```

2. **Get the correct secret from Stripe:**
   - Go to Stripe Dashboard → Developers → Webhooks
   - Click on your webhook endpoint
   - Click "Reveal" next to "Signing secret"
   - Copy the secret

3. **Compare them:**
   - They should match EXACTLY
   - No extra spaces
   - No quotes
   - Should start with `whsec_`

4. **Update if different:**
   ```env
   STRIPE_WEBHOOK_SECRET=whsec_your_correct_secret_here
   ```

### Step 2: Restart Your Server

After updating the webhook secret:
```bash
# Stop your server (Ctrl+C)
# Then restart it
cd server
npm run dev
```

### Step 3: Test the Webhook

1. Make a test payment
2. Check your server logs for:
   - `📥 Webhook received`
   - `✅ Webhook signature verified successfully` ← This should appear now!
   - `📨 Processing webhook event: checkout.session.completed`
   - `✅ License generated and email sent successfully`

### Step 4: If Still Failing

Check the enhanced error messages in your server logs. The updated code will show:
- Whether signature header exists
- Whether webhook secret is set
- Detailed troubleshooting steps

---

## Quick Diagnostic

Run this to check your webhook configuration:

```bash
# Check if webhook secret is set
Get-Content server\.env | Select-String "STRIPE_WEBHOOK"

# Check server logs after a payment
# Look for the new debug messages
```

---

## Updated Code Features

The webhook handler has been updated with:
1. **Better error messages** - Shows exactly what's wrong
2. **Debug logging** - Shows webhook details for troubleshooting
3. **Improved raw body handling** - Better support for proxies/ngrok
4. **Development mode fallback** - Can process events without verification in dev (not secure for production!)

---

## Common Scenarios

### Scenario 1: Using ngrok for Local Development

1. Start ngrok: `ngrok http 5000`
2. Copy the HTTPS URL (e.g., `https://abc123.ngrok-free.app`)
3. In Stripe Dashboard, set webhook URL to: `https://abc123.ngrok-free.app/api/webhook`
4. Copy the webhook secret from Stripe
5. Add to `.env`: `STRIPE_WEBHOOK_SECRET=whsec_...`
6. Restart server
7. Test payment

**Note:** Every time you restart ngrok, you get a new URL. Update the webhook endpoint in Stripe!

### Scenario 2: Using Stripe CLI

1. Run: `stripe listen --forward-to localhost:5000/api/webhook`
2. Copy the webhook secret (starts with `whsec_`)
3. Add to `.env`: `STRIPE_WEBHOOK_SECRET=whsec_...`
4. Restart server
5. Test payment

### Scenario 3: Production Deployment

1. Deploy your backend
2. Get your backend URL (e.g., `https://your-backend.azurewebsites.net`)
3. In Stripe Dashboard, set webhook URL to: `https://your-backend.azurewebsites.net/api/webhook`
4. Copy the webhook secret
5. Add to your hosting platform's environment variables
6. Restart/redeploy
7. Test payment

---

## Verification Checklist

After fixing, verify:

- [ ] `STRIPE_WEBHOOK_SECRET` is set in `.env` (or production env vars)
- [ ] Webhook secret matches the one in Stripe Dashboard
- [ ] Webhook endpoint URL in Stripe matches your server URL
- [ ] Server restarted after updating webhook secret
- [ ] Test payment shows: `✅ Webhook signature verified successfully`
- [ ] Server logs show: `📨 Processing webhook event: checkout.session.completed`
- [ ] Server logs show: `✅ License generated and email sent successfully`
- [ ] Email is received (check spam folder too)

---

## Still Having Issues?

1. **Check server logs** - The new code provides detailed debug info
2. **Verify webhook secret** - Make sure it matches Stripe Dashboard exactly
3. **Check webhook URL** - Make sure it matches where your server is running
4. **Test mode vs Live** - Make sure you're using the correct mode
5. **Check Stripe Dashboard** - Look at webhook delivery logs to see what Stripe is sending

---

## Summary

The webhook signature verification error is preventing your webhooks from being processed, which means:
- ❌ Orders aren't being completed
- ❌ Licenses aren't being generated
- ❌ Emails aren't being sent

**Most likely fix:** Update `STRIPE_WEBHOOK_SECRET` in your `.env` to match the secret in Stripe Dashboard, then restart your server.

