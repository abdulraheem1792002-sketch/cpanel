# Email Configuration Issues & Solutions

## ✅ Current Status: Your Email Configuration is WORKING!

Your test email was sent successfully, which means:
- SMTP connection is working
- Authentication is successful
- Email can be sent

However, here are potential email issues you might encounter and how to fix them:

---

## Common Email Configuration Issues

### 1. ❌ Missing Environment Variables

**Symptoms:**
- Server logs show: `⚠️ Email service not configured. Emails will be logged to console only.`
- No emails sent, but license keys are logged to console

**Required Variables:**
```env
EMAIL_HOST=smtp.office365.com
EMAIL_PORT=587
EMAIL_USER=your-email@domain.com
EMAIL_PASS=your-password
```

**Solution:**
- Add all 4 variables to your `server/.env` file
- Restart your server after adding them
- For production (Netlify/Azure), add them to environment variables in your hosting platform

---

### 2. ❌ Wrong SMTP Host or Port

**Symptoms:**
- Connection timeout errors
- `ECONNREFUSED` errors
- `ETIMEDOUT` errors

**Common SMTP Settings:**

**Office 365 / Outlook:**
```env
EMAIL_HOST=smtp.office365.com
EMAIL_PORT=587
```

**Gmail:**
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
```

**Other Providers:**
- Check your email provider's documentation for SMTP settings
- Common ports: 587 (TLS), 465 (SSL), 25 (not recommended)

**Solution:**
- Verify SMTP settings with your email provider
- Test connection using: `node server/test-email.js`

---

### 3. ❌ Authentication Failed

**Symptoms:**
- `Invalid login` errors
- `535 Authentication failed` errors
- `535-5.7.8 Username and Password not accepted`

**Common Causes:**

**Office 365:**
- Regular password might not work
- Need to use **App Password** instead
- Or enable "Less secure app access" (if available)

**Gmail:**
- Must use **App Password** (not regular password)
- Requires 2-factor authentication to be enabled first
- Generate app password: Google Account → Security → App passwords

**Solution for Office 365:**
1. Go to Microsoft Account Security
2. Enable "App passwords" or "Less secure app access"
3. Generate an App Password
4. Use the App Password in `EMAIL_PASS`

**Solution for Gmail:**
1. Enable 2-Factor Authentication
2. Go to: Google Account → Security → App passwords
3. Generate a new app password
4. Use the app password in `EMAIL_PASS`

---

### 4. ❌ Email Provider Blocking Connection

**Symptoms:**
- Connection works but emails are rejected
- `550 5.7.1 Client does not have permissions` errors
- `554 5.7.1 Relay access denied` errors

**Common Causes:**
- Email provider blocking SMTP from your server IP
- Firewall blocking port 587
- Account security settings too strict

**Solution:**
- Check email provider's security settings
- Whitelist your server IP (if possible)
- Use App Password instead of regular password
- Check if SMTP is enabled for your account

---

### 5. ❌ Wrong "From" Address

**Symptoms:**
- Emails sent but rejected by recipient's server
- SPF/DKIM failures
- Emails marked as spam

**Current Configuration:**
```javascript
from: `"License Pal" <${process.env.EMAIL_USER || 'info@licensepal.co'}>`
```

**Solution:**
- Make sure `EMAIL_USER` matches the "from" address domain
- For Office 365: Use your actual Office 365 email
- For Gmail: Use your Gmail address
- Verify SPF/DKIM records for your domain (if using custom domain)

---

### 6. ❌ Environment Variables Not Loading

**Symptoms:**
- Variables set in `.env` but not being read
- Server shows "Email service not configured" even though variables exist

**Common Causes:**
- `.env` file in wrong location (should be in `server/` directory)
- Server not restarted after adding variables
- Variables have extra spaces or quotes
- Wrong file name (should be `.env`, not `env` or `.env.example`)

**Solution:**
1. Verify `.env` file is in `server/` directory
2. Check file name is exactly `.env` (not `.env.txt` or `env`)
3. Remove any quotes around values:
   ```env
   # ❌ Wrong
   EMAIL_USER="info@licensepal.co"
   
   # ✅ Correct
   EMAIL_USER=info@licensepal.co
   ```
4. Remove trailing spaces
5. Restart server after changes

---

### 7. ❌ Production Environment Variables Not Set

**Symptoms:**
- Works locally but not in production
- Emails not sent from deployed server

**Solution:**
- **For Netlify:** Add environment variables in Netlify Dashboard → Site settings → Environment variables
- **For Azure:** Add in Azure Portal → Configuration → Application settings
- **For other platforms:** Add in your hosting platform's environment variables section

**Required for Production:**
```env
EMAIL_HOST=smtp.office365.com
EMAIL_PORT=587
EMAIL_USER=info@licensepal.co
EMAIL_PASS=your-app-password
```

---

### 8. ❌ Emails Going to Spam

**Symptoms:**
- Emails sent successfully (no errors)
- But recipients don't receive them (check spam folder)

**Causes:**
- No SPF/DKIM records for domain
- "From" address doesn't match domain
- Email content triggers spam filters
- Low sender reputation

**Solution:**
- Set up SPF record for your domain
- Set up DKIM signing
- Use a proper "from" address matching your domain
- Avoid spam trigger words in subject/content
- Ask recipients to mark as "Not Spam" and add to contacts

---

### 9. ❌ Rate Limiting / Quota Exceeded

**Symptoms:**
- Works initially but stops working after sending many emails
- `550 5.7.1 Daily sending quota exceeded` errors

**Solution:**
- Check your email provider's sending limits
- Office 365: Usually 10,000 emails/day
- Gmail: Usually 500 emails/day for free accounts
- Consider using a dedicated email service (SendGrid, Mailgun, etc.) for high volume

---

### 10. ❌ Network/Firewall Issues

**Symptoms:**
- Connection timeout
- Can't reach SMTP server
- Works on localhost but not on server

**Solution:**
- Check if port 587 is open on your server
- Verify firewall allows outbound SMTP connections
- Test from server: `telnet smtp.office365.com 587`
- Use alternative port 465 (SSL) if 587 is blocked

---

## How to Test Your Email Configuration

### Method 1: Use the Test Script
```bash
cd server
node test-email.js
```

This will:
- Check if all variables are set
- Test SMTP connection
- Send a test email

### Method 2: Use the API Endpoint
```bash
# Check email configuration
curl https://your-backend-url.com/api/license/email/check
```

Response:
```json
{
  "success": true,
  "emailConfigured": true,
  "emailHost": "smtp.office365.com",
  "emailPort": "587",
  "emailUser": "inf***",
  "message": "Email service is configured"
}
```

### Method 3: Check Server Logs
After a payment, look for:
- `📧 Attempting to send license email to...`
- `✅ License generated and email sent successfully` (success)
- `❌ Failed to send email` (failure with error details)

---

## Quick Diagnostic Checklist

Run through this checklist if emails aren't working:

- [ ] All 4 email variables set in `.env`:
  - [ ] `EMAIL_HOST`
  - [ ] `EMAIL_PORT`
  - [ ] `EMAIL_USER`
  - [ ] `EMAIL_PASS`
- [ ] `.env` file is in `server/` directory
- [ ] Server restarted after adding variables
- [ ] Test script passes: `node server/test-email.js`
- [ ] Using App Password (for Office 365/Gmail)
- [ ] SMTP host and port are correct
- [ ] No extra spaces/quotes in `.env` values
- [ ] Production environment variables set (if deployed)
- [ ] Check spam folder
- [ ] Check server logs for email errors
- [ ] Webhook is receiving events (check for `📥 Webhook received`)

---

## Your Current Configuration Status

✅ **WORKING:**
- EMAIL_HOST: smtp.office365.com
- EMAIL_PORT: 587
- EMAIL_USER: info@licensepal.co
- EMAIL_PASS: *** (configured)
- SMTP Connection: ✅ Successful
- Test Email: ✅ Sent successfully

**If you're still not receiving emails after payment, the issue is likely:**
1. **Webhook not reaching your server** (not an email config issue)
2. **Email going to spam folder** (check spam/junk)
3. **Webhook not processing orders** (check server logs for webhook events)

---

## Need Help?

If you encounter any of these issues:
1. Run the test script: `node server/test-email.js`
2. Check server logs for specific error messages
3. Verify environment variables are set correctly
4. Test SMTP connection manually
5. Check email provider's security settings

