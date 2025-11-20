# Azure Cosmos DB Setup Guide for License Pal

This guide will walk you through setting up Azure Cosmos DB with MongoDB API to replace your current MongoDB Atlas database.

## 📋 Prerequisites

- Azure account (create one at [azure.com](https://azure.com) if you don't have one)
- Azure subscription (free tier available)
- Basic understanding of Azure Portal

---

## 🚀 Step-by-Step Setup

### Step 1: Create Azure Cosmos DB Account

1. **Log in to Azure Portal**
   - Go to [portal.azure.com](https://portal.azure.com)
   - Sign in with your Azure account

2. **Create a New Resource**
   - Click **"Create a resource"** (or use the search bar)
   - Search for **"Azure Cosmos DB"**
   - Click **"Create"**

3. **Configure Basic Settings**
   - **Subscription**: Select your Azure subscription
   - **Resource Group**: 
     - Create new: `licensepal-rg` (or use existing)
   - **Account Name**: `licensepal-cosmos` (must be globally unique)
   - **API**: Select **"MongoDB"** ⚠️ **IMPORTANT: Choose MongoDB API**
   - **Location**: Choose closest region to your users
   - **Capacity Mode**: 
     - **Serverless** (recommended for development/testing - pay per request)
     - **Provisioned throughput** (for production - fixed cost)

4. **Review and Create**
   - Review your settings
   - Click **"Review + create"**
   - Click **"Create"**
   - Wait 5-10 minutes for deployment

---

### Step 2: Get Connection String

1. **Navigate to Your Cosmos DB Account**
   - Go to **"All resources"** in Azure Portal
   - Click on your Cosmos DB account (`licensepal-cosmos`)

2. **Get Connection String**
   - In the left menu, click **"Connection strings"** (under "Settings")
   - You'll see:
     - **PRIMARY CONNECTION STRING** (use this)
     - **SECONDARY CONNECTION STRING** (backup)
   
3. **Copy the Connection String**
   - It will look like:
     ```
     mongodb://licensepal-cosmos:YOUR_PASSWORD@licensepal-cosmos.mongo.cosmos.azure.com:10255/?ssl=true&replicaSet=globaldb&retrywrites=false&maxIdleTimeMS=120000&appName=@licensepal-cosmos@
     ```
   - **Note**: Replace `YOUR_PASSWORD` with the actual password shown

---

### Step 3: Create Database and Collections

1. **Open Data Explorer**
   - In your Cosmos DB account, click **"Data Explorer"** (left menu)

2. **Create Database**
   - Click **"New Database"**
   - **Database id**: `licensepal` (or your preferred name)
   - **Throughput**: 
     - Serverless: Leave default
     - Provisioned: Start with 400 RU/s (can scale later)
   - Click **"OK"**

3. **Create Collections**
   - Click on your database → **"New Collection"**
   
   **Collection 1: orders**
   - **Collection id**: `orders`
   - **Shard key**: `_id` (or leave empty for small collections)
   - Click **"OK"**
   
   **Collection 2: licenses**
   - **Collection id**: `licenses`
   - **Shard key**: `_id` (or leave empty for small collections)
   - Click **"OK"**

   > **Note**: Cosmos DB will automatically create these collections when your app first writes to them, but creating them manually gives you more control.

---

### Step 4: Update Your Application

1. **Update Environment Variables**

   Edit `server/.env`:
   ```env
   # Replace your MongoDB Atlas connection string with Cosmos DB connection string
   MONGO_URI=mongodb://licensepal-cosmos:YOUR_PASSWORD@licensepal-cosmos.mongo.cosmos.azure.com:10255/licensepal?ssl=true&replicaSet=globaldb&retrywrites=false&maxIdleTimeMS=120000&appName=@licensepal-cosmos@
   ```

   **Important Notes:**
   - Replace `YOUR_PASSWORD` with the actual password from Azure Portal
   - The database name (`licensepal`) is specified after the port number
   - Keep all the query parameters (`?ssl=true&...`)

2. **No Code Changes Required!** ✅
   - Your existing Mongoose models and code will work as-is
   - Cosmos DB MongoDB API is compatible with MongoDB drivers
   - Your `Order` and `License` models will work without modification

---

### Step 5: Test the Connection

1. **Start Your Server**
   ```bash
   cd server
   npm start
   ```

2. **Check Connection Logs**
   - You should see: `✅ MongoDB connected successfully`
   - If you see errors, verify:
     - Connection string is correct
     - Password is correct
     - Firewall rules allow your IP (see Step 6)

---

### Step 6: Configure Firewall (Important!)

By default, Cosmos DB blocks all connections for security.

1. **Add Your IP Address**
   - In Cosmos DB account, click **"Networking"** (left menu)
   - Under **"Firewall"**:
     - **"Allow access from Azure portal"**: ✅ Enabled
     - **"Allow access from my IP"**: 
       - Click **"Add my current IP"**
       - Or manually add IP addresses
   - Click **"Save"**

2. **For Production (Allow All IPs - Not Recommended)**
   - Only use for testing
   - Add `0.0.0.0/0` to allowed IPs
   - ⚠️ **Security Risk**: Only do this if you have strong authentication

3. **For Azure Services**
   - If deploying to Azure App Service, enable **"Allow access from Azure datacenters"**

---

## 🔄 Migration from MongoDB Atlas

If you have existing data in MongoDB Atlas:

### Option 1: Azure Data Migration Tool (Recommended)

1. **Use Azure Database Migration Service**
   - Create a migration project in Azure Portal
   - Source: MongoDB Atlas connection string
   - Target: Cosmos DB connection string
   - Run migration

### Option 2: Manual Export/Import

1. **Export from MongoDB Atlas**
   ```bash
   mongodump --uri="mongodb+srv://user:pass@cluster.mongodb.net/licensepal" --out=./backup
   ```

2. **Import to Cosmos DB**
   ```bash
   mongorestore --uri="mongodb://licensepal-cosmos:password@licensepal-cosmos.mongo.cosmos.azure.com:10255/licensepal?ssl=true&replicaSet=globaldb" ./backup/licensepal
   ```

---

## 💰 Cost Considerations

### Serverless Mode (Development/Testing)
- **Free Tier**: First 1000 RU/s and 50 GB storage free per month
- **Pay per request**: Only pay for what you use
- **Best for**: Low to medium traffic, unpredictable workloads

### Provisioned Throughput (Production)
- **Minimum**: 400 RU/s (~$24/month)
- **Scales**: Can auto-scale based on demand
- **Best for**: Predictable workloads, high availability requirements

### Storage Costs
- **First 25 GB**: Free
- **Additional**: ~$0.25/GB per month

---

## 🔒 Security Best Practices

1. **Connection Strings**
   - Never commit connection strings to Git
   - Use Azure Key Vault for production
   - Rotate passwords regularly

2. **Network Security**
   - Use firewall rules to restrict access
   - Enable private endpoints for production
   - Use Azure Active Directory authentication (advanced)

3. **Access Control**
   - Use least privilege principle
   - Create separate accounts for different environments

---

## 🐛 Troubleshooting

### Connection Timeout
- **Issue**: Can't connect to Cosmos DB
- **Solution**: 
  - Check firewall rules (Step 6)
  - Verify connection string format
  - Check if account is fully deployed

### Authentication Failed
- **Issue**: "Authentication failed" error
- **Solution**:
  - Verify password in connection string
  - Check if account name is correct
  - Ensure you're using PRIMARY connection string

### Slow Queries
- **Issue**: Queries are slow
- **Solution**:
  - Check RU/s (Request Units) - may need to increase
  - Add indexes for frequently queried fields
  - Review query patterns

### Index Issues
- **Issue**: Unique indexes not working
- **Solution**:
  - Cosmos DB handles indexes differently
  - Use `unique: true` in schema (Mongoose handles it)
  - Check Data Explorer for index status

---

## 📊 Monitoring

1. **Metrics in Azure Portal**
   - Go to your Cosmos DB account
   - Click **"Metrics"** to see:
     - Request units consumed
     - Storage usage
     - Request count
     - Latency

2. **Set Up Alerts**
   - Click **"Alerts"** → **"New alert rule"**
   - Monitor:
     - High RU consumption
     - Storage limits
     - Failed requests

---

## ✅ Verification Checklist

- [ ] Cosmos DB account created with MongoDB API
- [ ] Database `licensepal` created
- [ ] Collections `orders` and `licenses` created
- [ ] Connection string copied and updated in `.env`
- [ ] Firewall rules configured
- [ ] Server connects successfully
- [ ] Can create orders and licenses
- [ ] Data appears in Azure Portal Data Explorer

---

## 🚀 Next Steps

1. **Test Your Application**
   - Create a test order
   - Verify license generation
   - Check email delivery

2. **Monitor Usage**
   - Watch RU consumption
   - Adjust throughput as needed

3. **Set Up Backups**
   - Enable automatic backups in Cosmos DB
   - Configure backup retention

4. **Production Deployment**
   - Use Azure Key Vault for secrets
   - Enable private endpoints
   - Set up monitoring and alerts

---

## 📚 Additional Resources

- [Azure Cosmos DB Documentation](https://docs.microsoft.com/azure/cosmos-db/)
- [MongoDB API Compatibility](https://docs.microsoft.com/azure/cosmos-db/mongodb/feature-support-36)
- [Cosmos DB Pricing Calculator](https://azure.microsoft.com/pricing/details/cosmos-db/)
- [Connection String Format](https://docs.microsoft.com/azure/cosmos-db/mongodb/connect-mongodb-account)

---

## 💡 Tips

1. **Start with Serverless** for development - it's cheaper and easier
2. **Use Data Explorer** in Azure Portal to view your data visually
3. **Monitor RU consumption** - optimize queries to reduce costs
4. **Enable auto-scale** in production for better cost management
5. **Use connection pooling** - Mongoose handles this automatically

---

**Need Help?** Check the main `TROUBLESHOOTING.md` file or Azure Cosmos DB documentation.

