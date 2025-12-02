# Azure App Service Deployment Notes

## 📁 Project Structure

Your project structure:
```
cpanel license/
├── server/          ← Backend code is here
│   ├── server.js    ← Entry point
│   ├── package.json
│   └── ...
└── client/          ← Frontend code (separate)
```

## ⚙️ Azure Configuration

### Startup Command
```
node server.js
```

### Working Directory
If deploying from root repository:
- Set to: `/home/site/wwwroot/server`
- Or use build command: `cd server && npm install && node server.js`

### Node Version
- Use Node 20 LTS in Azure App Service

## 🔧 Environment Variables Required

Make sure these are set in Azure App Service → Configuration:

1. `MONGO_URI` - Your Azure Cosmos DB connection string
2. `STRIPE_SECRET_KEY` - Your Stripe secret key
3. `STRIPE_WEBHOOK_SECRET` - Your Stripe webhook secret
4. `FRONTEND_URL` - `https://licensepal.netlify.app`
5. `PORT` - Leave empty (Azure sets this automatically)
6. `NODE_ENV` - `production` (optional)

## 🚀 Quick Deploy Steps

1. Push code to GitHub
2. Create Azure App Service
3. Connect to GitHub in Deployment Center
4. Set startup command: `node server.js`
5. Add all environment variables
6. Save and wait for deployment

## ✅ Verify Deployment

Test these URLs after deployment:
- Health: `https://your-app.azurewebsites.net/api/health`
- Products: `https://your-app.azurewebsites.net/api/products`

Both should return JSON responses.

