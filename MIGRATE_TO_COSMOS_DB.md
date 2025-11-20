# Migrate Data from MongoDB Atlas to Azure Cosmos DB

This guide will help you migrate your existing data from MongoDB Atlas to Azure Cosmos DB.

## 📋 Prerequisites

- MongoDB Atlas connection string (source)
- Azure Cosmos DB connection string (destination)
- MongoDB tools installed (`mongodump` and `mongorestore`)
- Access to both databases

---

## 🚀 Method 1: Using mongodump and mongorestore (Recommended)

This is the easiest and most reliable method for small to medium databases.

### Step 1: Install MongoDB Database Tools

If you don't have `mongodump` and `mongorestore` installed:

**Windows:**
1. Download MongoDB Database Tools from: https://www.mongodb.com/try/download/database-tools
2. Extract and add to your PATH, or use the full path to the executables

**macOS:**
```bash
brew install mongodb-database-tools
```

**Linux:**
```bash
# Ubuntu/Debian
wget https://fastdl.mongodb.org/tools/db/mongodb-database-tools-ubuntu2004-x86_64-100.9.4.tgz
tar -xzf mongodb-database-tools-*.tgz
export PATH=$PATH:$(pwd)/mongodb-database-tools-ubuntu2004-x86_64-100.9.4/bin
```

### Step 2: Export Data from MongoDB Atlas

1. **Get your MongoDB Atlas connection string:**
   - From your `server/.env` or `server/env.example`:
     ```
     mongodb+srv://abubakar1176t_db_user:2BBb55d8u0Q7Mxjt@licensepal.ilmtlly.mongodb.net/licensepal
     ```

2. **Export the database:**
   ```bash
   mongodump --uri="mongodb+srv://abubakar1176t_db_user:2BBb55d8u0Q7Mxjt@licensepal.ilmtlly.mongodb.net/licensepal" --out=./mongodb-backup
   ```

   **What this does:**
   - Connects to MongoDB Atlas
   - Exports all collections from the `licensepal` database
   - Saves to `./mongodb-backup/licensepal/` folder

3. **Verify the backup:**
   ```bash
   # Windows PowerShell
   dir mongodb-backup\licensepal
   
   # Linux/macOS
   ls mongodb-backup/licensepal
   ```
   
   You should see folders for your collections:
   - `orders.bson` and `orders.metadata.json`
   - `licenses.bson` and `licenses.metadata.json`

### Step 3: Get Azure Cosmos DB Connection String

1. Go to Azure Portal
2. Navigate to your Cosmos DB account
3. Click **"Connection strings"** (under Settings)
4. Copy the **PRIMARY CONNECTION STRING**
5. **Important:** Add the database name to the connection string:
   ```
   mongodb://licensepal:YOUR_PASSWORD@licensepal.mongo.cosmos.azure.com:10255/licensepal?ssl=true&replicaSet=globaldb&retrywrites=false&maxIdleTimeMS=120000&appName=@licensepal@
   ```
   
   Notice `/licensepal` after the port number - that's your database name.

### Step 4: Import Data to Azure Cosmos DB

1. **Import the database:**
   ```bash
   mongorestore --uri="mongodb://licensepal:YOUR_PASSWORD@licensepal.mongo.cosmos.azure.com:10255/licensepal?ssl=true&replicaSet=globaldb&retrywrites=false&maxIdleTimeMS=120000&appName=@licensepal@" --drop mongodb-backup/licensepal
   ```

   **Parameters explained:**
   - `--uri`: Your Cosmos DB connection string
   - `--drop`: Drops existing collections before importing (optional, use if you want to replace existing data)
   - `mongodb-backup/licensepal`: Path to your backup folder

2. **What happens:**
   - Connects to Azure Cosmos DB
   - Creates collections if they don't exist
   - Imports all documents from your backup
   - Shows progress for each collection

### Step 5: Verify the Migration

1. **Check in Azure Portal:**
   - Go to your Cosmos DB account
   - Click **"Data Explorer"**
   - Expand `licensepal` database
   - Check `orders` and `licenses` collections
   - Click on collections to see documents

2. **Count documents:**
   ```bash
   # Connect using MongoDB shell or Compass
   # Or use Azure Portal Data Explorer to view documents
   ```

3. **Test with your application:**
   - Update `server/.env` with Cosmos DB connection string
   - Start your server
   - Verify orders and licenses are accessible

---

## 🔄 Method 2: Using Azure Database Migration Service (Advanced)

This method is better for large databases or automated migrations.

### Step 1: Create Migration Project

1. In Azure Portal, search for **"Azure Database Migration Service"**
2. Create a new migration project
3. Select:
   - **Source:** MongoDB
   - **Target:** Azure Cosmos DB (MongoDB API)

### Step 2: Configure Source (MongoDB Atlas)

1. Enter MongoDB Atlas connection string
2. Test connection

### Step 3: Configure Target (Cosmos DB)

1. Enter Cosmos DB connection string
2. Select database and collections to migrate
3. Configure migration settings

### Step 4: Run Migration

1. Start the migration
2. Monitor progress in Azure Portal
3. Wait for completion

---

## 🛠️ Troubleshooting

### Issue: Connection timeout during export

**Solution:**
- Check MongoDB Atlas IP whitelist
- Add your current IP to MongoDB Atlas network access
- Use `--host` and `--port` instead of connection string if needed

### Issue: Authentication failed during import

**Solution:**
- Verify Cosmos DB password is correct
- Check firewall rules in Azure Portal (add your IP)
- Ensure connection string includes database name

### Issue: "Collection already exists" error

**Solution:**
- Use `--drop` flag to replace existing collections:
  ```bash
  mongorestore --uri="..." --drop mongodb-backup/licensepal
  ```
- Or manually delete collections in Azure Portal Data Explorer first

### Issue: Slow import/export

**Solution:**
- This is normal for large databases
- Be patient, let it complete
- Check network connection
- For very large databases, consider Azure Database Migration Service

### Issue: Missing data after migration

**Solution:**
- Verify source database has data:
  ```bash
  # Connect to MongoDB Atlas and check
  mongo "mongodb+srv://..." --eval "db.orders.count()"
  ```
- Check import logs for errors
- Verify connection strings are correct
- Check Azure Cosmos DB Data Explorer

---

## ✅ Post-Migration Checklist

- [ ] All collections migrated (`orders`, `licenses`)
- [ ] Document counts match between source and destination
- [ ] Tested application connection to Cosmos DB
- [ ] Verified sample documents in Azure Portal
- [ ] Updated `server/.env` with Cosmos DB connection string
- [ ] Tested creating new orders/licenses
- [ ] Verified existing data is accessible

---

## 🔒 Security Notes

1. **Connection Strings:**
   - Never commit connection strings to Git
   - Use environment variables
   - Rotate passwords after migration

2. **Backup:**
   - Keep the `mongodb-backup` folder as a backup
   - Store it securely
   - Delete it after verifying migration

3. **Firewall:**
   - Remove your IP from MongoDB Atlas after migration (optional)
   - Keep Cosmos DB firewall rules configured

---

## 📊 Expected Collections

Your migration should include:

1. **orders** collection
   - Contains all order records
   - Fields: userEmail, product, amount, licenseKey, paymentStatus, etc.

2. **licenses** collection
   - Contains all license records
   - Fields: licenseKey, product, orderId, status, ipAddress, etc.

---

## 🚀 Quick Command Reference

```bash
# Export from MongoDB Atlas
mongodump --uri="mongodb+srv://user:pass@cluster.mongodb.net/licensepal" --out=./mongodb-backup

# Import to Azure Cosmos DB
mongorestore --uri="mongodb://account:pass@account.mongo.cosmos.azure.com:10255/licensepal?ssl=true&replicaSet=globaldb&retrywrites=false&maxIdleTimeMS=120000&appName=@account@" --drop mongodb-backup/licensepal

# Verify export (check file sizes)
dir mongodb-backup\licensepal  # Windows
ls -lh mongodb-backup/licensepal  # Linux/macOS
```

---

## 💡 Tips

1. **Test First:** Export and import a small test collection first
2. **Backup:** Always keep a backup of your original data
3. **Timing:** Do migration during low-traffic period
4. **Monitor:** Watch Azure Portal for any errors during import
5. **Verify:** Double-check document counts after migration

---

## 📞 Need Help?

If you encounter issues:
1. Check the troubleshooting section above
2. Review Azure Cosmos DB logs in Azure Portal
3. Verify both connection strings are correct
4. Ensure firewall rules allow your IP

---

**Ready to migrate?** Start with Step 1 of Method 1 above!

