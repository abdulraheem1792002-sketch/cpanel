# Troubleshooting Guide

## Common Issues and Solutions

### 500 Internal Server Error on Checkout

#### Issue: "Stripe is not configured"
**Solution:**
1. Create a `.env` file in the `server` directory
2. Add your Stripe secret key:
   ```env
   STRIPE_SECRET_KEY=sk_test_your_actual_stripe_secret_key
   ```
3. Get your Stripe keys from: https://dashboard.stripe.com/test/apikeys
4. Restart the server after adding the key

#### Issue: "MongoDB connection error"
**Solution:**
1. Verify your MongoDB connection string in `server/.env`
2. Check if your IP is whitelisted in MongoDB Atlas
3. Ensure the database name is correct

#### Issue: "Invalid price for item"
**Solution:**
- This means the cart items don't have a valid price
- Check that products are being loaded correctly from `/api/products`
- Verify the cart context is storing items with price property

### Server Not Running

**Check:**
1. Is the server running on port 5000?
   ```bash
   cd server
   npm run dev
   ```
2. Check for errors in the terminal
3. Verify MongoDB connection is successful

### CORS Errors

**Solution:**
- Ensure `FRONTEND_URL` in `server/.env` matches your client URL
- Default: `http://localhost:5173`

### Testing Without Real Stripe Keys

For development/testing, you can use Stripe test mode:
1. Sign up for a free Stripe account
2. Get test API keys from the dashboard
3. Use test card: `4242 4242 4242 4242`
4. Any future expiry date and any CVC

### Debug Steps

1. **Check Server Logs:**
   - Look for error messages in the server terminal
   - Check for Stripe initialization warnings

2. **Check Browser Console:**
   - Open browser DevTools (F12)
   - Check Network tab for failed requests
   - Check Console for error messages

3. **Verify Environment Variables:**
   ```bash
   # In server directory
   cat .env
   # Should show STRIPE_SECRET_KEY=sk_test_...
   ```

4. **Test API Endpoint:**
   ```bash
   curl http://localhost:5000/api/health
   # Should return: {"status":"OK","message":"License Pal API is running"}
   ```

5. **Check Cart Data:**
   - Open browser console
   - Check what's in the cart when you click checkout
   - Verify items have: id, name, price, quantity

