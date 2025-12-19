# Webhook URL Fix

## The Problem

Your webhook endpoint URL in Stripe Dashboard is:
```
https://microstomatous-autographic-amari.ngrok-free.dev
```

But it should be:
```
https://microstomatous-autographic-amari.ngrok-free.dev/api/webhook
```

The `/api/webhook` path is missing!

## How to Fix

1. **Go to Stripe Dashboard:**
   - Navigate to: Developers → Webhooks
   - Click on your webhook destination "engaging-serenity"
   - Click "Edit destination" button

2. **Update the Endpoint URL:**
   - Change from: `https://microstomatous-autographic-amari.ngrok-free.dev`
   - Change to: `https://microstomatous-autographic-amari.ngrok-free.dev/api/webhook`
   - Click "Save"

3. **Verify the Signing Secret:**
   - The signing secret should be: `whsec_i4uJx34vJWENtBUvTBG6v4komjhxWqHr`
   - This matches your `.env` file ✅

4. **Restart Your Server:**
   ```bash
   # Stop server (Ctrl+C)
   cd server
   npm run dev
   ```

5. **Test Again:**
   - Make a test payment
   - Check server logs for: `✅ Webhook signature verified successfully`
   - Check Stripe Dashboard - events should now show as "Succeeded" instead of "Failed"

## Important Notes

- **ngrok URL Changes:** Every time you restart ngrok, you get a new URL. You'll need to update the webhook endpoint in Stripe each time.
- **Keep ngrok Running:** Make sure ngrok is running while testing
- **Check Both:** Make sure both your server AND ngrok are running

## Verification

After fixing, you should see in Stripe Dashboard:
- Events showing as "Succeeded" (green) instead of "Failed" (red)
- Response time should be reasonable (not errors)

In your server logs, you should see:
- `📥 Webhook received`
- `✅ Webhook signature verified successfully`
- `📨 Processing webhook event: checkout.session.completed`
- `✅ License generated and email sent successfully`

