# Deployment Guide for License Pal

This guide will help you deploy both frontend (Netlify) and backend (various options) for your License Pal application.

## 🎯 Overview

- **Frontend**: Deployed on Netlify ✅ (Already done)
- **Backend**: Needs to be deployed (Choose one option below)

---

## 🚀 Step 1: Deploy Backend

You need to deploy your backend server so the frontend can make API calls. Choose one of these options:

### Option A: Railway (Recommended - Easiest)

1. **Sign up**: Go to [railway.app](https://railway.app) and sign up with GitHub
2. **Create Project**: Click "New Project" → "Deploy from GitHub repo"
3. **Select Repository**: Choose your License Pal repository
4. **Configure**:
   - **Root Directory**: Select `server` folder
   - **Build Command**: Leave empty (or `npm install`)
   - **Start Command**: `npm start`
5. **Add Environment Variables**:
   - Go to your project → Variables
   - Add all variables from `server/.env`:
     ```
     PORT=5000
     MONGO_URI=your_azure_cosmos_db_connection_string
     STRIPE_SECRET_KEY=your_stripe_secret_key
     STRIPE_WEBHOOK_SECRET=your_webhook_secret
     CPANEL_API_KEY=your_cpanel_api_key
     EMAIL_HOST=smtp.office365.com
     EMAIL_PORT=587
     EMAIL_USER=info@licensepal.co
     EMAIL_PASS=your_email_password
     FRONTEND_URL=https://licensepal.netlify.app
     ```
6. **Get Backend URL**: Railway will give you a URL like `https://your-app.railway.app`
7. **Update Webhook**: In Stripe Dashboard, update webhook URL to `https://your-app.railway.app/api/webhook`

### Option B: Render

1. **Sign up**: Go to [render.com](https://render.com) and sign up
2. **Create Web Service**: Click "New" → "Web Service"
3. **Connect Repository**: Connect your GitHub repository
4. **Configure**:
   - **Name**: `licensepal-backend`
   - **Root Directory**: `server`
   - **Environment**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
5. **Add Environment Variables**: Same as Railway (see above)
6. **Get Backend URL**: Render will give you a URL like `https://your-app.onrender.com`

### Option C: Azure App Service

1. **Azure Portal**: Go to [portal.azure.com](https://portal.azure.com)
2. **Create App Service**: 
   - Click "Create a resource" → "Web App"
   - Configure settings
   - Deployment: Connect to GitHub
3. **Configure**:
   - **Runtime stack**: Node.js
   - **Startup command**: `npm start`
4. **Add Environment Variables**: In Configuration → Application settings
5. **Get Backend URL**: `https://your-app.azurewebsites.net`

### Option D: Heroku

1. **Sign up**: Go to [heroku.com](https://heroku.com)
2. **Create App**: Click "New" → "Create new app"
3. **Deploy**: Connect GitHub and deploy
4. **Configure**: Add environment variables in Settings → Config Vars
5. **Get Backend URL**: `https://your-app.herokuapp.com`

---

## 🔧 Step 2: Configure Frontend (Netlify)

After deploying your backend, you need to tell Netlify where your backend is:

1. **Go to Netlify Dashboard**: [app.netlify.com](https://app.netlify.com)
2. **Select Your Site**: Click on `licensepal`
3. **Site Settings**: Click "Site settings" → "Environment variables"
4. **Add Variable**:
   - **Key**: `VITE_API_URL`
   - **Value**: Your backend URL (e.g., `https://your-app.railway.app`)
   - **Scopes**: All scopes (Production, Deploy previews, Branch deploys)
5. **Redeploy**: 
   - Go to "Deploys" tab
   - Click "Trigger deploy" → "Clear cache and deploy site"

---

## 🔐 Step 3: Environment Variables Checklist

### Backend Environment Variables (Add to your hosting platform)

```env
PORT=5000
MONGO_URI=mongodb+srv://itcsdbadmin:7yRoBQ6VE*pntc4W@itcsmongodbsrv1.global.mongocluster.cosmos.azure.com/licensepal?tls=true&authMechanism=SCRAM-SHA-256&retrywrites=false&maxIdleTimeMS=120000
STRIPE_SECRET_KEY=sk_live_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
CPANEL_API_KEY=your_cpanel_api_key
EMAIL_HOST=smtp.office365.com
EMAIL_PORT=587
EMAIL_USER=info@licensepal.co
EMAIL_PASS=your_outlook_password
FRONTEND_URL=https://licensepal.netlify.app
```

### Frontend Environment Variables (Add to Netlify)

```env
VITE_STRIPE_PUBLISHABLE_KEY=pk_live_your_stripe_publishable_key
VITE_API_URL=https://your-backend-url.railway.app
```

**Important**: 
- Use `pk_live_` and `sk_live_` for production (not `pk_test_` or `sk_test_`)
- Replace `your-backend-url.railway.app` with your actual backend URL

---

## 🔔 Step 4: Configure Stripe Webhook

1. **Go to Stripe Dashboard**: [dashboard.stripe.com](https://dashboard.stripe.com)
2. **Webhooks**: Click "Developers" → "Webhooks"
3. **Add Endpoint**:
   - **URL**: `https://your-backend-url.railway.app/api/webhook`
   - **Events**: Select `checkout.session.completed` and `payment_intent.succeeded`
4. **Copy Webhook Secret**: Copy the webhook signing secret (starts with `whsec_`)
5. **Update Backend**: Add `STRIPE_WEBHOOK_SECRET` to your backend environment variables

---

## ✅ Step 5: Test Your Deployment

1. **Test Frontend**: Visit `https://licensepal.netlify.app`
2. **Test API**: Visit `https://your-backend-url.railway.app/api/health`
   - Should return: `{"status":"OK","message":"License Pal API is running"}`
3. **Test Products**: Visit `https://licensepal.netlify.app/pricing`
   - Should show products (no 404 error)
4. **Test Checkout**: Try adding a product to cart and going to checkout

---

## 🐛 Troubleshooting

### Issue: 404 Error on `/api/products`

**Solution**:
- Check that `VITE_API_URL` is set in Netlify environment variables
- Make sure you redeployed after adding the variable
- Verify your backend URL is correct and accessible

### Issue: CORS Errors

**Solution**:
- Make sure `FRONTEND_URL` in backend is set to `https://licensepal.netlify.app`
- Check backend CORS configuration allows your frontend domain

### Issue: Backend Not Starting

**Solution**:
- Check backend logs in your hosting platform
- Verify all environment variables are set correctly
- Make sure `MONGO_URI` is correct and database is accessible
- Check that port is configured correctly (some platforms use `PORT` env var automatically)

### Issue: Webhook Not Working

**Solution**:
- Verify webhook URL is correct in Stripe Dashboard
- Check that `STRIPE_WEBHOOK_SECRET` is set in backend
- Test webhook endpoint manually
- Check backend logs for webhook errors

---

## 📝 Quick Reference

### Backend Deployment Checklist
- [ ] Backend deployed to hosting platform
- [ ] All environment variables added
- [ ] Backend URL is accessible (test `/api/health`)
- [ ] Database connection working
- [ ] Stripe webhook configured

### Frontend Deployment Checklist
- [ ] `VITE_API_URL` set in Netlify
- [ ] `VITE_STRIPE_PUBLISHABLE_KEY` set in Netlify
- [ ] Site redeployed after adding variables
- [ ] Frontend can fetch products (no 404)
- [ ] Checkout flow works

---

## 🎉 You're Done!

Once everything is configured:
- Frontend: `https://licensepal.netlify.app`
- Backend: `https://your-backend-url.railway.app` (or your chosen platform)

Your License Pal application should now be fully functional in production!

---

## 💡 Pro Tips

1. **Use Production Stripe Keys**: Switch from test keys (`pk_test_`, `sk_test_`) to live keys (`pk_live_`, `sk_live_`)
2. **Monitor Logs**: Regularly check backend logs for errors
3. **Set Up Monitoring**: Consider adding error tracking (Sentry, etc.)
4. **Backup Database**: Regularly backup your Azure Cosmos DB
5. **SSL Certificates**: Most platforms provide SSL automatically, but verify it's enabled

---

**Need Help?** Check the main `TROUBLESHOOTING.md` file or your hosting platform's documentation.

