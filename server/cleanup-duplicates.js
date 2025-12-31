/**
 * Cleanup Duplicate Subscriptions and Licenses Script
 * 
 * This script identifies and removes duplicate subscriptions and licenses
 * that may have been created due to webhook retry issues.
 * 
 * Run with: node cleanup-duplicates.js
 * 
 * Add --dry-run flag to preview what would be deleted without actually deleting:
 *   node cleanup-duplicates.js --dry-run
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Subscription from './models/Subscription.js';
import License from './models/License.js';

dotenv.config();

const isDryRun = process.argv.includes('--dry-run');

async function connectDB() {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('❌ MongoDB URI not found in environment variables');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    process.exit(1);
  }
}

async function findDuplicateSubscriptions() {
  console.log('\n📋 Finding duplicate subscriptions...');
  
  // Find subscriptions grouped by stripeSubscriptionId + userEmail + ipAddress
  const duplicates = await Subscription.aggregate([
    {
      $match: {
        stripeSubscriptionId: { $ne: null }
      }
    },
    {
      $group: {
        _id: {
          stripeSubscriptionId: '$stripeSubscriptionId',
          userEmail: '$userEmail',
          ipAddress: '$ipAddress'
        },
        count: { $sum: 1 },
        docs: { $push: { id: '$_id', createdAt: '$createdAt', licenseKey: '$licenseKey' } }
      }
    },
    {
      $match: {
        count: { $gt: 1 }
      }
    }
  ]);

  return duplicates;
}

async function findDuplicateLicenses() {
  console.log('\n📋 Finding duplicate licenses by key...');
  
  // Find licenses with the same licenseKey (should never happen, but check anyway)
  const duplicates = await License.aggregate([
    {
      $group: {
        _id: '$licenseKey',
        count: { $sum: 1 },
        docs: { $push: { id: '$_id', createdAt: '$createdAt', ipAddress: '$ipAddress' } }
      }
    },
    {
      $match: {
        count: { $gt: 1 }
      }
    }
  ]);

  return duplicates;
}

async function findOrphanedLicenses() {
  console.log('\n📋 Finding licenses without matching subscriptions...');
  
  // Get all subscription licenseIds
  const subscriptions = await Subscription.find({ licenseId: { $ne: null } }).select('licenseId');
  const subscriptionLicenseIds = subscriptions.map(s => s.licenseId.toString());
  
  // Find licenses that are not referenced by any subscription
  const allLicenses = await License.find({});
  const orphaned = allLicenses.filter(l => !subscriptionLicenseIds.includes(l._id.toString()));
  
  return orphaned;
}

async function cleanupDuplicateSubscriptions(duplicates) {
  console.log(`\n🔧 ${isDryRun ? '[DRY RUN] Would clean' : 'Cleaning'} ${duplicates.length} duplicate subscription groups...`);
  
  let deletedCount = 0;
  
  for (const group of duplicates) {
    console.log(`\n  Group: ${group._id.userEmail} - IP: ${group._id.ipAddress}`);
    console.log(`    StripeSubscriptionId: ${group._id.stripeSubscriptionId}`);
    console.log(`    Found ${group.count} duplicates`);
    
    // Sort by createdAt to keep the first one
    const sortedDocs = group.docs.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const keepDoc = sortedDocs[0];
    const deleteIds = sortedDocs.slice(1).map(d => d.id);
    
    console.log(`    ✓ Keeping: ${keepDoc.id} (created: ${new Date(keepDoc.createdAt).toISOString()})`);
    
    for (const doc of sortedDocs.slice(1)) {
      console.log(`    ✗ ${isDryRun ? 'Would delete' : 'Deleting'}: ${doc.id} (created: ${new Date(doc.createdAt).toISOString()})`);
    }
    
    if (!isDryRun && deleteIds.length > 0) {
      await Subscription.deleteMany({ _id: { $in: deleteIds } });
      deletedCount += deleteIds.length;
    } else if (isDryRun) {
      deletedCount += deleteIds.length;
    }
  }
  
  console.log(`\n${isDryRun ? '📊 Would delete' : '✅ Deleted'} ${deletedCount} duplicate subscription(s)`);
  return deletedCount;
}

async function main() {
  console.log('🚀 Subscription/License Cleanup Script');
  console.log('=' .repeat(50));
  
  if (isDryRun) {
    console.log('⚠️  DRY RUN MODE - No changes will be made');
  }
  
  await connectDB();
  
  // Find duplicates
  const duplicateSubscriptions = await findDuplicateSubscriptions();
  const duplicateLicenses = await findDuplicateLicenses();
  
  console.log(`\n📊 Summary:`);
  console.log(`  - Duplicate subscription groups: ${duplicateSubscriptions.length}`);
  console.log(`  - Duplicate license groups: ${duplicateLicenses.length}`);
  
  if (duplicateSubscriptions.length === 0 && duplicateLicenses.length === 0) {
    console.log('\n✅ No duplicates found! Your database is clean.');
    await mongoose.connection.close();
    return;
  }
  
  // Show duplicate details
  if (duplicateSubscriptions.length > 0) {
    console.log('\n📋 Duplicate Subscriptions:');
    for (const group of duplicateSubscriptions) {
      console.log(`  - ${group._id.userEmail} / IP: ${group._id.ipAddress} - ${group.count} copies`);
      group.docs.forEach((doc, i) => {
        console.log(`      ${i + 1}. ID: ${doc.id}, License: ${doc.licenseKey || 'none'}, Created: ${new Date(doc.createdAt).toISOString()}`);
      });
    }
  }
  
  if (duplicateLicenses.length > 0) {
    console.log('\n📋 Duplicate Licenses:');
    for (const group of duplicateLicenses) {
      console.log(`  - Key: ${group._id} - ${group.count} copies`);
    }
  }
  
  // Cleanup
  if (duplicateSubscriptions.length > 0) {
    await cleanupDuplicateSubscriptions(duplicateSubscriptions);
  }
  
  if (!isDryRun) {
    console.log('\n✅ Cleanup complete!');
  } else {
    console.log('\n💡 Run without --dry-run flag to actually delete duplicates');
  }
  
  await mongoose.connection.close();
  console.log('\n👋 Database connection closed');
}

main().catch(error => {
  console.error('❌ Script error:', error);
  process.exit(1);
});





