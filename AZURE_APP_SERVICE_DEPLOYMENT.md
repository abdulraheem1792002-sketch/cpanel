# Complete Guide: Deploy License Pal Backend to Azure App Service

This is a comprehensive step-by-step guide to deploy your License Pal backend to Azure App Service.

---

## 📋 Prerequisites

- Azure account ([azure.com](https://azure.com) - free tier available)
- Azure subscription
- GitHub account (for deployment)
- Your backend code ready

---

## 🚀 Step 1: Prepare Your Code

### 1.1 Ensure Your Code is on GitHub

1. **Initialize Git** (if not already done):
   ```bash
   cd "C:\Users\Administrator\Desktop\cpanel license"
   git init
   git add .
   git commit -m "Initial commit"
   ```

2. **Create GitHub Repository**:
   - Go to [github.com](https://github.com)
   - Click "New repository"
   - Name: `licensepal` (or your preferred name)
   - Make it **Public** or **Private** (your choice)
   - **Don't** initialize with README
   - Click "Create repository"

3. **Push to GitHub**:
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/licensepal.git
   git branch -M main
   git push -u origin main
   ```

### 1.2 Verify .gitignore

Make sure `.gitignore` includes:
```
node_modules/
.env
*.log
.DS_Store
```

---

## 🎯 Step 2: Create Azure App Service

### 2.1 Sign in to Azure Portal

1. Go to [portal.azure.com](https://portal.azure.com)
2. Sign in with your Azure account

### 2.2 Create Web App

1. **Click "Create a resource"** (top left, green button)
   - Or search for "Web App" in the search bar

2. **Fill in Basic Information**:
   - **Subscription**: Select your Azure subscription
   - **Resource Group**: 
     - Click "Create new"
     - Name: `licensepal-rg` (or your preferred name)
     - Click "OK"
   
   - **Name**: `licensepal-backend` (must be globally unique)
     - Azure will show if it's available
     - This will be your URL: `https://licensepal-backend.azurewebsites.net`
   
   - **Publish**: **Code** (not Docker Container)
   
   - **Runtime stack**: **Node 20 LTS** (or latest LTS version)
   
   - **Operating System**: **Linux** (recommended) or Windows
     - Linux is cheaper and recommended
   
   - **Region**: Choose closest to your users
     - Example: `East US`, `West Europe`, `Southeast Asia`

3. **Click "Next : Deployment"**

### 2.3 Configure Deployment

1. **Continuous Deployment**: 
   - **Enable**: ✅ Yes
   - **Source**: **GitHub**
   - Click "Authorize" if not already authorized
   - **Organization**: Your GitHub username
   - **Repository**: `licensepal` (your repository name)
   - **Branch**: `main` (or `master`)
   - **Build provider**: **GitHub Actions** (recommended)

2. **Click "Next : Networking"** (or skip if you want defaults)

### 2.4 Networking (Optional)

- Leave defaults for now
- You can configure later if needed

3. **Click "Next : Monitoring"** (or skip)

### 2.5 Monitoring (Optional)

- **Enable Application Insights**: Optional (for monitoring)
- Leave disabled for now to save costs

4. **Click "Next : Tags"** (or skip)

### 2.6 Tags (Optional)

- Add tags if you want to organize resources
- Example: `Project: LicensePal`, `Environment: Production`

5. **Click "Review + create"**

### 2.7 Review and Create

1. Review all settings
2. Click **"Create"**
3. Wait 2-3 minutes for deployment to complete
4. Click **"Go to resource"** when done

---

## ⚙️ Step 3: Configure Application Settings

### 3.1 Navigate to Configuration

1. In your App Service, click **"Configuration"** in the left menu
2. Click **"Application settings"** tab

### 3.2 Add Environment Variables

Click **"+ New application setting"** for each variable:

#### Required Variables:

1. **PORT**
   - Name: `PORT`
   - Value: `5000` (or leave empty - Azure sets this automatically)
   - Click "OK"

2. **MONGO_URI**
   - Name: `MONGO_URI`
   - Value: `mongodb+srv://itcsdbadmin:7yRoBQ6VE*pntc4W@itcsmongodbsrv1.global.mongocluster.cosmos.azure.com/licensepal?tls=true&authMechanism=SCRAM-SHA-256&retrywrites=false&maxIdleTimeMS=120000`
   - Click "OK"

3. **STRIPE_SECRET_KEY**
   - Name: `STRIPE_SECRET_KEY`
   - Value: Your Stripe secret key (starts with `sk_live_` or `sk_test_`)
   - Click "OK"

4. **STRIPE_WEBHOOK_SECRET**
   - Name: `STRIPE_WEBHOOK_SECRET`
   - Value: Your Stripe webhook secret (starts with `whsec_`)
   - Click "OK"

5. **FRONTEND_URL**
   - Name: `FRONTEND_URL`
   - Value: `https://licensepal.netlify.app`
   - Click "OK"

#### Optional Variables:

6. **CPANEL_API_KEY** (if you have it)
   - Name: `CPANEL_API_KEY`
   - Value: Your cPanel API key
   - Click "OK"

7. **EMAIL_HOST**
   - Name: `EMAIL_HOST`
   - Value: `smtp.office365.com`
   - Click "OK"

8. **EMAIL_PORT**
   - Name: `EMAIL_PORT`
   - Value: `587`
   - Click "OK"

9. **EMAIL_USER**
   - Name: `EMAIL_USER`
   - Value: `info@licensepal.co`
   - Click "OK"

10. **EMAIL_PASS**
    - Name: `EMAIL_PASS`
    - Value: Your email password
    - Click "OK"

11. **NODE_ENV** (Optional but recommended)
    - Name: `NODE_ENV`
    - Value: `production`
    - Click "OK"

### 3.3 Save Configuration

1. After adding all variables, click **"Save"** at the top
2. Click **"Continue"** when prompted
3. Wait for the app to restart (takes 1-2 minutes)

---

## 🔧 Step 4: Configure Deployment Settings

### 4.1 Set Startup Command

1. Go to **"Configuration"** → **"General settings"** tab
2. Scroll to **"Startup Command"**
3. Enter: `node server.js`
4. Click **"Save"**

### 4.2 Set Working Directory (if needed)

1. In **"General settings"**, find **"Working Directory"**
2. Set to: `/home/site/wwwroot/server` (if your server folder is in a subdirectory)
   - Or leave empty if `server.js` is in the root
3. Click **"Save"**

---

## 📁 Step 5: Configure Project Structure

Since your server code is in the `server` folder, you need to tell Azure where to find it:

### Option A: Using GitHub Actions (Recommended)

1. **Create `.github/workflows` folder** in your repository root:
   ```bash
   mkdir .github
   mkdir .github\workflows
   ```

2. **Create deployment file**: `.github/workflows/azure-deploy.yml`
   ```yaml
   name: Deploy to Azure App Service

   on:
     push:
       branches:
         - main
     workflow_dispatch:

   jobs:
     build-and-deploy:
       runs-on: ubuntu-latest
       
       steps:
       - name: Checkout code
         uses: actions/checkout@v3
       
       - name: Setup Node.js
         uses: actions/setup-node@v3
         with:
           node-version: '20'
       
       - name: Install dependencies
         working-directory: ./server
         run: npm install
       
       - name: Build (if needed)
         working-directory: ./server
         run: npm run build || echo "No build script"
       
       - name: Deploy to Azure
         uses: azure/webapps-deploy@v2
         with:
           app-name: 'licensepal-backend'
           publish-profile: ${{ secrets.AZURE_WEBAPP_PUBLISH_PROFILE }}
           package: ./server
   ```

3. **Get Publish Profile**:
   - In Azure Portal → Your App Service
   - Click **"Get publish profile"** (top toolbar)
   - Download the `.PublishSettings` file

4. **Add GitHub Secret**:
   - Go to your GitHub repository
   - Click **"Settings"** → **"Secrets and variables"** → **"Actions"**
   - Click **"New repository secret"**
   - Name: `AZURE_WEBAPP_PUBLISH_PROFILE`
   - Value: Copy entire contents of the `.PublishSettings` file
   - Click **"Add secret"**

### Option B: Using Deployment Center (Simpler)

1. In Azure Portal → Your App Service
2. Click **"Deployment Center"** in left menu
3. **Source**: GitHub
4. **Organization**: Your GitHub username
5. **Repository**: `licensepal`
6. **Branch**: `main`
7. **Build provider**: **GitHub Actions**
8. Click **"Save"**

Azure will automatically create the workflow file for you!

---

## 🔄 Step 6: Update Deployment Configuration

### 6.1 Configure Build Settings

1. Go to **"Deployment Center"** → **"Settings"** tab
2. **Build configuration**:
   - **Build command**: `cd server && npm install`
   - **Output directory**: `server`
   - Or use the **"Configure"** button to set up build

### 6.2 Alternative: Use SCM_DO_BUILD_DURING_DEPLOYMENT

1. Go to **"Configuration"** → **"Application settings"**
2. Add new setting:
   - Name: `SCM_DO_BUILD_DURING_DEPLOYMENT`
   - Value: `true`
3. Click **"Save"**

---

## 🧪 Step 7: Test Your Deployment

### 7.1 Check Deployment Status

1. Go to **"Deployment Center"** → **"Logs"** tab
2. Check if deployment is successful
3. Look for any errors

### 7.2 Test Health Endpoint

1. Go to your App Service URL: `https://licensepal-backend.azurewebsites.net/api/health`
2. Should return: `{"status":"OK","message":"License Pal API is running"}`

### 7.3 Test Products Endpoint

1. Visit: `https://licensepal-backend.azurewebsites.net/api/products`
2. Should return JSON with products array

### 7.4 Check Logs

1. Go to **"Log stream"** in left menu
2. Watch for any errors
3. Look for: `✅ MongoDB connected successfully`
4. Look for: `🚀 Server running on port...`

---

## 🔐 Step 8: Configure CORS (If Needed)

Your CORS is already configured in `server.js`, but verify:

1. In **"Configuration"** → **"CORS"**
2. Make sure **"Allowed Origins"** includes:
   - `https://licensepal.netlify.app`
   - `http://localhost:5173` (for local testing)
3. Or leave empty if you're handling CORS in code (which you are)

---

## 🔔 Step 9: Update Stripe Webhook

1. Go to [Stripe Dashboard](https://dashboard.stripe.com)
2. Click **"Developers"** → **"Webhooks"**
3. Edit your webhook endpoint (or create new):
   - **URL**: `https://licensepal-backend.azurewebsites.net/api/webhook`
   - **Events**: Select `checkout.session.completed` and `payment_intent.succeeded`
4. **Copy webhook secret** (starts with `whsec_`)
5. **Update in Azure**: Go to App Service → Configuration → Add `STRIPE_WEBHOOK_SECRET`

---

## 🌐 Step 10: Update Frontend (Netlify)

1. Go to [Netlify Dashboard](https://app.netlify.com)
2. Select your site → **"Site settings"** → **"Environment variables"**
3. Add/Update:
   - **Key**: `VITE_API_URL`
   - **Value**: `https://licensepal-backend.azurewebsites.net`
4. **Redeploy**: Go to **"Deploys"** → **"Trigger deploy"** → **"Clear cache and deploy site"**

---

## 🐛 Troubleshooting

### Issue: "Cannot GET /"

**Solution**:
- Check startup command is set to `node server.js`
- Verify working directory is correct
- Check logs for errors

### Issue: MongoDB Connection Failed

**Solution**:
- Verify `MONGO_URI` is correct in Configuration
- Check Azure Cosmos DB firewall allows Azure services
- In Cosmos DB → Networking → Enable "Allow access from Azure datacenters"

### Issue: Deployment Failed

**Solution**:
- Check GitHub Actions logs (if using GitHub Actions)
- Verify all files are committed to GitHub
- Check build command is correct
- Verify Node.js version matches (should be 20 LTS)

### Issue: 404 on API Routes

**Solution**:
- Verify routes are properly imported in `server.js`
- Check that `server.js` is the entry point
- Review application logs

### Issue: Environment Variables Not Working

**Solution**:
- Make sure you clicked "Save" after adding variables
- Wait for app restart (1-2 minutes)
- Check variable names match exactly (case-sensitive)
- Restart the app manually: **"Overview"** → **"Restart"**

### Issue: Port Already in Use

**Solution**:
- Azure automatically sets `PORT` environment variable
- Your code already handles this: `const PORT = process.env.PORT || 5000`
- No action needed

---

## 📊 Monitoring Your App

### View Logs

1. **Log Stream** (Real-time):
   - Go to **"Log stream"** in left menu
   - See live logs

2. **Application Logs**:
   - Go to **"Log stream"** → Enable "Application Logging"
   - Or use **"Advanced Tools"** → **"Go"** → **"Log stream"**

### View Metrics

1. Go to **"Metrics"** in left menu
2. Monitor:
   - HTTP Server Errors
   - Response Time
   - Requests
   - CPU/Memory usage

---

## 💰 Cost Optimization

### Free Tier Options

- **Free Tier**: Limited (1 GB storage, 60 minutes compute/day)
- **Basic Tier**: ~$13/month (recommended for production)
- **Standard Tier**: ~$55/month (for higher traffic)

### Tips to Reduce Costs

1. Use **Linux** instead of Windows (cheaper)
2. Use **Basic B1** tier for small apps
3. Enable **"Always On"** only if needed (costs extra)
4. Monitor usage in **"Cost Management"**

---

## ✅ Deployment Checklist

- [ ] Code pushed to GitHub
- [ ] Azure App Service created
- [ ] All environment variables added
- [ ] Startup command configured
- [ ] Deployment Center connected to GitHub
- [ ] Health endpoint working (`/api/health`)
- [ ] Products endpoint working (`/api/products`)
- [ ] MongoDB connection successful
- [ ] Stripe webhook updated
- [ ] Frontend updated with backend URL
- [ ] CORS configured correctly
- [ ] Logs checked for errors

---

## 🎉 You're Done!

Your backend should now be live at:
**`https://licensepal-backend.azurewebsites.net`**

### Test Your Deployment

1. **Health Check**: `https://licensepal-backend.azurewebsites.net/api/health`
2. **Products**: `https://licensepal-backend.azurewebsites.net/api/products`
3. **Frontend**: Should now work without 404 errors

---

## 📝 Quick Reference

### Important URLs

- **Azure Portal**: [portal.azure.com](https://portal.azure.com)
- **Your App Service**: `https://licensepal-backend.azurewebsites.net`
- **GitHub Repository**: Your repository URL
- **Stripe Dashboard**: [dashboard.stripe.com](https://dashboard.stripe.com)

### Important Settings

- **Runtime**: Node 20 LTS
- **Startup Command**: `node server.js`
- **Port**: Auto-set by Azure (use `process.env.PORT`)

---

## 🔄 Updating Your App

After making changes:

1. **Commit and push to GitHub**:
   ```bash
   git add .
   git commit -m "Your update message"
   git push origin main
   ```

2. **Azure will automatically deploy** (if using GitHub Actions)
3. **Or manually deploy**: Deployment Center → Sync

---

## 🆘 Need Help?

- **Azure Documentation**: [docs.microsoft.com/azure/app-service](https://docs.microsoft.com/azure/app-service)
- **Check Logs**: App Service → Log stream
- **Azure Support**: Available in Azure Portal

---

**Congratulations! Your License Pal backend is now deployed on Azure App Service! 🚀**

