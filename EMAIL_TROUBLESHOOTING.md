# Email Troubleshooting Guide

## Problem: License Key Emails Not Being Sent

If customers are not receiving license key emails after payment, follow these steps to diagnose and fix the issue.

## Common Causes

### 1. Email Service Not Configured

**Symptoms:**
- Payment completes successfully
- License key is generated
- No email is received
- Server logs show: `⚠️ Email service not configured. Emails will be logged to console only.`

**Solution:**
1. Set the following environment variables in your `server/.env` file:
   ```
   EMAIL_HOST=smtp.office365.com
   EMAIL_PORT=587
   EMAIL_USER=your-email@domain.com
   EMAIL_PASS=your-email-password
   ```

2. For Office 365/Outlook:
   - Use your full email address for `EMAIL_USER`
   - You may need to use an "App Password" instead of your regular password
   - Enable "Less secure app access" or use OAuth2

3. For Gmail:
   - Use `smtp.gmail.com` for `EMAIL_HOST`
   - Use port `587`
   - Enable "Less secure app access" or use an App Password

4. Restart your server after updating environment variables

### 2. Webhook Not Receiving Events

**Symptoms:**
- Payment completes on Stripe
- No webhook events logged in server
- Orders remain in "pending" status

**Solution:**
1. **Check Stripe Webhook Configuration:**
   - Go to Stripe Dashboard → Developers → Webhooks
   - Ensure webhook endpoint is configured: `https://your-domain.com/api/webhook`
   - Verify the webhook secret is set in `STRIPE_WEBHOOK_SECRET`

2. **For Local Development:**
   - Use Stripe CLI: `stripe listen --forward-to localhost:5000/api/webhook`
   - Copy the webhook secret and set it in your `.env` file

3. **Check Server Logs:**
   - Look for: `📥 Webhook received`
   - Look for: `📨 Processing webhook event: checkout.session.completed`
   - If these don't appear, webhooks are not reaching your server

### 3. Email Sending Fails Silently

**Symptoms:**
- Webhook is received
- License is generated
- Email attempt fails but error is not visible

**Solution:**
1. Check server logs for email errors:
   - Look for: `❌ Email sending failed:`
   - Look for: `⚠️ IMPORTANT: License key for order...`

2. Common email errors:
   - **Authentication failed**: Check EMAIL_USER and EMAIL_PASS
   - **Connection timeout**: Check EMAIL_HOST and EMAIL_PORT
   - **SMTP server rejected**: Verify email credentials

## Diagnostic Tools

### Check Email Configuration

Make a GET request to:
```
GET /api/license/email/check
```

Response will show:
- Whether email is configured
- Email host and port
- Configuration status

### Manually Resend Email

If an order was completed but email wasn't sent, you can manually resend:

```
POST /api/license/resend-email/:orderId
```

Example:
```bash
curl -X POST http://localhost:5000/api/license/resend-email/ORDER_ID_HERE
```

### Check Order Status

Query the database to check order status:
- `emailSent`: `true` if email was sent successfully
- `emailSentAt`: Timestamp when email was sent
- `emailError`: Error message if email failed

## Testing Email Service

1. **Test Email Configuration:**
   ```bash
   curl http://localhost:5000/api/license/email/check
   ```

2. **Check Server Logs:**
   - After a payment, check logs for:
     - `📧 Attempting to send license email to...`
     - `✅ License generated and email sent successfully...`
     - OR `❌ Failed to send email...`

3. **Verify Webhook is Working:**
   - Check logs for: `📥 Webhook received`
   - Check logs for: `💳 Checkout session completed`

## Quick Fix Checklist

- [ ] `EMAIL_USER` is set in `server/.env`
- [ ] `EMAIL_PASS` is set in `server/.env`
- [ ] `EMAIL_HOST` is correct (smtp.office365.com or smtp.gmail.com)
- [ ] `EMAIL_PORT` is correct (587 for TLS)
- [ ] Server was restarted after updating `.env`
- [ ] Stripe webhook endpoint is configured
- [ ] `STRIPE_WEBHOOK_SECRET` is set (for production)
- [ ] Check server logs for errors
- [ ] Test email configuration using `/api/license/email/check`

## Fallback: License Key in Console

If email fails, the license key is always logged to the server console:
```
⚠️ IMPORTANT: License key for order ORDER_ID (user@email.com): LICENSE_KEY
```

Check your server logs to retrieve the license key manually if needed.

## Support

If issues persist:
1. Check server logs for detailed error messages
2. Verify all environment variables are set correctly
3. Test email configuration using the diagnostic endpoint
4. Check Stripe webhook logs in Stripe Dashboard

