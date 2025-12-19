# Fixing Netlify 404 Errors and Email Issues

## Issue 1: Netlify 404 Errors (FIXED ✅)

### Problem
When navigating to routes like `/pricing`, `/success`, `/dashboard`, etc., Netlify shows a 404 error because it tries to find those files on the server, but they don't exist (React Router handles client-side routing).

### Solution Applied
I've created two files to fix this:

1. **`client/public/_redirects`** - Netlify redirects file
2. **`client/netlify.toml`** - Netlify configuration file

Both files tell Netlify to redirect all routes to `index.html` so React Router can handle them.

### Next Steps for Netlify Deployment:

1. **Rebuild and redeploy your site:**
   ```bash
   cd client
   npm run build
   ```
   Then push to GitHub and Netlify will auto-deploy.

2. **Verify the files are in your build:**
   - The `_redirects` file should be in `client/dist/_redirects` after building
   - The `netlify.toml` should be in the root of your repository

3. **If using Netlify UI:**
   - Go to Site settings → Build & deploy
   - Build command: `cd client && npm run build`
   - Publish directory: `client/dist`

---

## Issue 2: Email Not Being Received

### Common Causes and Solutions

#### 1. Check if Webhook is Receiving Events

**Problem:** If Stripe webhooks aren't reaching your server, orders won't be processed and emails won't be sent.

**Solution:**
- For **local development**: Use ngrok (see `NGROK_WEBHOOK_SETUP.md`)
- For **production**: Make sure your webhook endpoint is configured in Stripe Dashboard

**Check webhook logs:**
- Look for `📥 Webhook received` in your server logs
- Look for `💳 Checkout session completed` 
- Look for `📧 Attempting to send license email`

#### 2. Check Email Configuration

**Test email configuration:**
```bash
# Make a GET request to check email config
curl https://your-backend-url.com/api/license/email/check
```

Or visit in browser: `https://your-backend-url.com/api/license/email/check`

**Response should show:**
```json
{
  "success": true,
  "emailConfigured": true,
  "emailHost": "smtp.office365.com",
  "emailPort": "587",
  "emailUser": "you***",
  "message": "Email service is configured"
}
```

**If `emailConfigured: false`:**
- Set `EMAIL_USER` and `EMAIL_PASS` in your server's environment variables
- For Netlify backend: Add these in Netlify → Site settings → Environment variables
- For other hosting: Add to your `.env` file or hosting platform's environment variables

#### 3. Check Server Logs for Email Errors

After a payment, check your server logs for:
- `✅ License generated and email sent successfully` - Email was sent
- `❌ Failed to send email` - Email failed, check the error message
- `⚠️ IMPORTANT: License key for order...` - Email failed, but license key is logged

**Common email errors:**
- **Authentication failed**: Wrong `EMAIL_USER` or `EMAIL_PASS`
- **Connection timeout**: Wrong `EMAIL_HOST` or `EMAIL_PORT`
- **SMTP server rejected**: Email provider blocking the connection

#### 4. Email Provider Specific Issues

**For Office 365/Outlook:**
```env
EMAIL_HOST=smtp.office365.com
EMAIL_PORT=587
EMAIL_USER=your-email@outlook.com
EMAIL_PASS=your-password-or-app-password
```
- May need to use an "App Password" instead of regular password
- Enable "Less secure app access" if available

**For Gmail:**
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```
- Must use an "App Password" (not your regular password)
- Enable 2-factor authentication first
- Generate app password: Google Account → Security → App passwords

**For other providers:**
- Check your email provider's SMTP settings
- Common ports: 587 (TLS), 465 (SSL), 25 (not recommended)

#### 5. Check Spam Folder

- Emails might be going to spam
- Check spam/junk folder
- Add sender to contacts if needed

#### 6. Manually Resend Email

If an order was completed but email wasn't sent, you can manually resend:

```bash
POST /api/license/resend-email/:orderId
```

Example:
```bash
curl -X POST https://your-backend-url.com/api/license/resend-email/ORDER_ID_HERE
```

---

## Diagnostic Checklist

### For Netlify 404 Errors:
- [ ] `_redirects` file exists in `client/public/`
- [ ] `netlify.toml` exists in `client/` directory
- [ ] Site has been rebuilt and redeployed
- [ ] Build output includes `_redirects` file in `dist/` folder

### For Email Issues:
- [ ] Webhook is configured in Stripe Dashboard (for production)
- [ ] `STRIPE_WEBHOOK_SECRET` is set in environment variables
- [ ] `EMAIL_USER` is set in environment variables
- [ ] `EMAIL_PASS` is set in environment variables
- [ ] `EMAIL_HOST` is correct for your email provider
- [ ] `EMAIL_PORT` is correct (usually 587)
- [ ] Server logs show webhook received
- [ ] Server logs show email attempt
- [ ] Check spam folder
- [ ] Test email config using `/api/license/email/check` endpoint

---

## Testing Steps

1. **Test Netlify routing:**
   - Deploy to Netlify
   - Navigate to `/pricing`, `/success`, etc.
   - Should not show 404 errors

2. **Test email configuration:**
   ```bash
   curl https://your-backend-url.com/api/license/email/check
   ```

3. **Test complete payment flow:**
   - Make a test payment
   - Check server logs for:
     - `📥 Webhook received`
     - `💳 Checkout session completed`
     - `📧 Attempting to send license email`
     - `✅ License generated and email sent successfully`
   - Check email inbox (and spam folder)

4. **If email fails:**
   - Check server logs for error message
   - Verify email credentials
   - Try manually resending: `POST /api/license/resend-email/:orderId`

---

## Quick Fixes

### Fix Netlify 404:
1. Make sure `_redirects` and `netlify.toml` are committed to Git
2. Push to GitHub
3. Netlify will auto-deploy
4. Routes should work now

### Fix Email:
1. Check email config: `GET /api/license/email/check`
2. If not configured, add `EMAIL_USER` and `EMAIL_PASS` to environment variables
3. Restart server
4. Test payment again
5. Check server logs for email status

---

## Support

If issues persist:
1. Check server logs for detailed error messages
2. Verify all environment variables are set correctly
3. Test email configuration endpoint
4. Check Stripe webhook logs in Stripe Dashboard
5. Verify webhook is receiving events (check server logs)

