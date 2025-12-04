# Setting Up ngrok for Stripe Webhook Testing

This guide will help you set up ngrok to forward Stripe webhooks to your local development server.

## Prerequisites

- Your backend server running on `http://localhost:5000`
- A Stripe account (test mode)
- ngrok installed (see installation below)

---

## Step 1: Install ngrok

### Option A: Download from Website (Recommended)
1. Go to [ngrok.com](https://ngrok.com/download)
2. Download ngrok for Windows
3. Extract the `ngrok.exe` file
4. Add to PATH or use full path

### Option B: Using Package Manager
```powershell
# Using Chocolatey
choco install ngrok

# Using Scoop
scoop install ngrok
```

### Option C: Direct Download
```powershell
# Download directly
Invoke-WebRequest https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-windows-amd64.zip -OutFile ngrok.zip
Expand-Archive ngrok.zip
```

---

## Step 2: Start Your Backend Server

**Terminal 1 - Start your server:**
```bash
cd server
npm run dev
```

Make sure you see:
```
✅ MongoDB connected successfully
🚀 Server running on port 5000
```

---

## Step 3: Start ngrok

**Terminal 2 - Start ngrok:**
```bash
ngrok http 5000
```

You should see output like:
```
ngrok                                                                              
                                                                                   
Session Status                online                                               
Account                       Your Account (Plan: Free)                            
Version                       3.x.x                                                 
Region                        United States (us)                                    
Latency                       -                                                     
Web Interface                 http://127.0.0.1:4040                                 
Forwarding                    https://abc123xyz.ngrok-free.app -> http://localhost:5000
                                                                                   
Connections                   ttl     opn     rt1     rt5     p50     p90           
                              0       0       0.00    0.00    0.00    0.00          
```

**Important:** Copy the HTTPS URL (e.g., `https://abc123xyz.ngrok-free.app`)

**Note:** 
- The URL changes every time you restart ngrok (unless you have a paid plan)
- Keep this terminal window open while testing
- You can also open `http://127.0.0.1:4040` in your browser to see webhook requests

---

## Step 4: Configure Stripe Webhook

1. **Go to Stripe Dashboard:**
   - Visit [dashboard.stripe.com](https://dashboard.stripe.com)
   - Make sure you're in **Test mode** (toggle in top right)

2. **Navigate to Webhooks:**
   - Click **"Developers"** in the left sidebar
   - Click **"Webhooks"**

3. **Add New Webhook Endpoint:**
   - Click **"+ Add endpoint"**
   - **Endpoint URL**: `https://abc123xyz.ngrok-free.app/api/webhook`
     - Replace `abc123xyz.ngrok-free.app` with YOUR ngrok URL
   - **Description**: "Local Development - License Pal"
   - **Events to send**: Click **"Select events"** and choose:
     - `checkout.session.completed` ✅
     - `payment_intent.succeeded` ✅
   - Click **"Add endpoint"**

4. **Copy Webhook Signing Secret:**
   - After creating the endpoint, click on it
   - Find **"Signing secret"** section
   - Click **"Reveal"** or **"Click to reveal"**
   - Copy the secret (starts with `whsec_`)
   - Example: `whsec_abc123xyz789...`

---

## Step 5: Update Your .env File

Open `server/.env` and add/update:

```env
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here
```

Replace `whsec_your_webhook_secret_here` with the secret you copied from Stripe.

**Important:** 
- Restart your server after updating `.env`
- The webhook secret is different for test mode and live mode
- If you restart ngrok and get a new URL, update the webhook endpoint in Stripe

---

## Step 6: Test the Webhook

1. **Make a test payment:**
   - Go to your app: `http://localhost:5173`
   - Add a product to cart
   - Go to checkout
   - Use Stripe test card: `4242 4242 4242 4242`
   - Any future expiry date (e.g., 12/34)
   - Any CVC (e.g., 123)
   - Complete the payment

2. **Check your server logs:**
   You should see:
   ```
   📥 Webhook received
   📨 Processing webhook event: checkout.session.completed
   💳 Checkout session completed: cs_test_...
   Generating license for order ...
   📧 Attempting to send license email to ...
   ✅ License generated and email sent successfully for order ...
   ```

3. **Check ngrok web interface:**
   - Open `http://127.0.0.1:4040` in your browser
   - You'll see all webhook requests and responses
   - Click on a request to see details

---

## Troubleshooting

### Issue: "Webhook Error: No signatures found"

**Solution:**
- Make sure `STRIPE_WEBHOOK_SECRET` is set in your `.env` file
- Restart your server after updating `.env`
- Verify the webhook secret in Stripe matches what's in your `.env`

### Issue: "Webhook signature verification failed"

**Solution:**
- The webhook secret might be wrong
- Copy the secret again from Stripe Dashboard
- Make sure there are no extra spaces in your `.env` file
- Restart your server

### Issue: Webhook not received

**Solution:**
1. Check ngrok is running: `ngrok http 5000`
2. Verify the webhook URL in Stripe matches your ngrok URL
3. Make sure your server is running on port 5000
4. Check ngrok web interface at `http://127.0.0.1:4040` to see if requests are coming through

### Issue: ngrok URL changed

**Solution:**
- Every time you restart ngrok, you get a new URL
- Update the webhook endpoint URL in Stripe Dashboard
- Or use ngrok's static domain feature (requires paid plan)

### Issue: "ngrok: command not found"

**Solution:**
- Make sure ngrok is installed
- Use full path: `C:\path\to\ngrok.exe http 5000`
- Or add ngrok to your system PATH

---

## Quick Reference Commands

```bash
# Start ngrok (Terminal 2)
ngrok http 5000

# Start server (Terminal 1)
cd server
npm run dev

# Check webhook requests
# Open browser: http://127.0.0.1:4040
```

---

## Alternative: Using Stripe CLI (No ngrok needed)

If you prefer not to use ngrok, you can use Stripe CLI:

1. **Install Stripe CLI:**
   ```powershell
   # Using Chocolatey
   choco install stripe-cli
   ```

2. **Login to Stripe:**
   ```bash
   stripe login
   ```

3. **Forward webhooks:**
   ```bash
   stripe listen --forward-to localhost:5000/api/webhook
   ```

4. **Copy the webhook secret** (starts with `whsec_`) and add to `.env`

This method doesn't require ngrok and works similarly!

---

## Notes

- **Free ngrok URLs expire** after 2 hours of inactivity or when you close ngrok
- **For production**, use your actual domain, not ngrok
- **Test mode webhooks** are separate from live mode webhooks
- Keep both terminals open (server + ngrok) while testing

---

## Next Steps

After setting up webhooks:
1. Test a payment end-to-end
2. Verify license key is generated
3. Check if email is sent (or check console logs)
4. See [EMAIL_TROUBLESHOOTING.md](./EMAIL_TROUBLESHOOTING.md) if emails aren't working

