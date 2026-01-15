import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync } from 'fs';

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables FIRST before importing routes
// Explicitly specify the path to .env file
const envPath = join(__dirname, '.env');
const result = dotenv.config({ path: envPath });

// Debug: Check if .env file was loaded
if (result.error) {
  console.error('❌ Error loading .env file:', result.error.message);
  console.log('💡 Make sure server/.env file exists in:', __dirname);
} else if (!existsSync(envPath)) {
  console.warn('⚠️  .env file not found at:', envPath);
  console.log('💡 Creating .env from env.example...');
} else {
  console.log('✅ .env file loaded successfully');
}

// Debug: Log important environment variables on startup
console.log('🔧 Environment Configuration:');
console.log('  FRONTEND_URL:', process.env.FRONTEND_URL || 'NOT SET (will use localhost:5173)');
console.log('  NODE_ENV:', process.env.NODE_ENV || 'development');
console.log('  PORT:', process.env.PORT || '5000');

// Debug: Check if Stripe key is loaded (only in development)
// Note: Routes use lazy initialization, so they'll check the key when first used
if (process.env.NODE_ENV !== 'production') {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (stripeKey) {
    const trimmedKey = stripeKey.trim();
    const isValid = trimmedKey.startsWith('sk_test_') || trimmedKey.startsWith('sk_live_');
    if (isValid) {
      console.log('✅ STRIPE_SECRET_KEY loaded:', trimmedKey.substring(0, 20) + '...');
      console.log('   Key length:', trimmedKey.length, 'characters');
    } else {
      console.warn('⚠️  STRIPE_SECRET_KEY found but format is invalid');
      console.log('   Key should start with sk_test_ or sk_live_');
    }
  } else {
    console.log('❌ STRIPE_SECRET_KEY not found in environment variables');
    console.log('💡 Make sure server/.env file exists and contains STRIPE_SECRET_KEY');
  }
}

import productRoutes from './routes/productRoutes.js';
import checkoutRoutes from './routes/checkoutRoutes.js';
import licenseRoutes from './routes/licenseRoutes.js';
import subscriptionRoutes from './routes/subscriptionRoutes.js';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import webhookRoutes from './routes/webhookRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import cron from 'node-cron';
import { checkRenewals, cancelExpiredSubscriptions } from './services/renewalService.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
// CORS Configuration - Support multiple origins
// FRONTEND_URL can be a single URL or comma-separated list of URLs
const getAllowedOrigins = () => {
  const origins = [];
  
  // Add default localhost for development
  origins.push('http://localhost:5173');
  
  // Parse FRONTEND_URL - can be single URL or comma-separated list
  if (process.env.FRONTEND_URL) {
    const urls = process.env.FRONTEND_URL.split(',').map(url => url.trim().replace(/\/$/, ''));
    origins.push(...urls);
  }
  
  // Add Azure Static Web Apps origin (default deployment URL)
  // This ensures the frontend can make requests even if FRONTEND_URL is not set
  const azureStaticWebAppUrl = 'https://zealous-rock-0501fcf0f.1.azurestaticapps.net';
  if (!origins.includes(azureStaticWebAppUrl)) {
    origins.push(azureStaticWebAppUrl);
  }
  
  // Remove duplicates and return
  return [...new Set(origins)];
};

const allowedOrigins = getAllowedOrigins();

// Log allowed origins on startup for debugging
console.log('🌐 CORS Allowed Origins:', allowedOrigins.join(', '));

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // Normalize origin by removing trailing slash
    const normalizedOrigin = origin.replace(/\/$/, '');
    
    // Check if the normalized origin is in the allowed list
    const isAllowed = allowedOrigins.some(allowed => {
      const normalizedAllowed = allowed.replace(/\/$/, '');
      return normalizedOrigin === normalizedAllowed;
    });
    
    if (isAllowed) {
      callback(null, true);
    } else {
      // Allow Azure Static Web App domains (frontend)
      if (normalizedOrigin.includes('.azurestaticapps.net')) {
        console.warn(`⚠️  CORS: Allowing Azure Static Web App origin: ${normalizedOrigin}`);
        console.warn(`💡 Consider adding this to FRONTEND_URL: ${normalizedOrigin}`);
        return callback(null, true);
      }
      
      // Allow cpanelforless.com domains (custom domain)
      if (normalizedOrigin.includes('cpanelforless.com')) {
        console.warn(`⚠️  CORS: Allowing cpanelforless.com domain: ${normalizedOrigin}`);
        console.warn(`💡 Consider adding this to FRONTEND_URL: ${normalizedOrigin}`);
        return callback(null, true);
      }
      
      // Allow Azure App Service domains (backend - for internal requests or SCM)
      // This handles cases where Azure routes requests internally
      if (normalizedOrigin.includes('.azurewebsites.net')) {
        console.warn(`⚠️  CORS: Allowing Azure App Service origin: ${normalizedOrigin}`);
        console.warn(`💡 This is unusual - requests should come from the frontend, not the backend domain`);
        return callback(null, true);
      }
      
      console.warn(`CORS blocked: ${origin} (normalized: ${normalizedOrigin})`);
      console.warn(`Allowed origins: ${allowedOrigins.join(', ')}`);
      console.warn(`💡 Tip: Add ${normalizedOrigin} to FRONTEND_URL environment variable if this is a valid frontend URL`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Add security headers for Google Sign-In compatibility
// Cross-Origin-Opener-Policy: same-origin-allow-popups allows Google Sign-In popup to communicate
app.use((req, res, next) => {
  // Set COOP header to allow Google Sign-In popup communication
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  // Set COEP header (optional, but helps with security)
  res.setHeader('Cross-Origin-Embedder-Policy', 'unsafe-none');
  // Ensure CORS headers are properly set
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  next();
});

// Stripe webhook needs raw body, so we handle it before express.json()
// Important: This must come before express.json() to preserve raw body for signature verification
app.use('/api/webhook', express.raw({ 
  type: 'application/json',
  verify: (req, res, buf) => {
    // Store raw body for webhook signature verification
    req.rawBody = buf;
  }
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/products', productRoutes);
app.use('/api', checkoutRoutes);
app.use('/api/license', licenseRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/webhook', webhookRoutes);

// Root route
app.get('/', (req, res) => {
  res.json({ 
    message: 'Cpanelforless API Server',
    status: 'Running',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      products: '/api/products',
      auth: '/api/auth',
      checkout: '/api/checkout',
      license: '/api/license',
      subscription: '/api/subscription',
      dashboard: '/api/dashboard',
      admin: '/api/admin',
      webhook: '/api/webhook'
    }
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Cpanelforless API is running' });
});

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI || 'mongodb+srv://abubakar1176t_db_user:2BBb55d8u0Q7Mxjt@licensepal.ilmtlly.mongodb.net/licensepal')
  .then(() => {
    console.log('✅ MongoDB connected successfully');
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      
      // Start cron jobs for subscription renewals
      // Run daily at 2 AM to check for renewals
      cron.schedule('0 2 * * *', async () => {
        console.log('⏰ Running daily renewal check...');
        await checkRenewals();
        await cancelExpiredSubscriptions();
      }, {
        scheduled: true,
        timezone: "UTC"
      });
      
      // Also run every hour to catch subscriptions that need immediate attention
      cron.schedule('0 * * * *', async () => {
        await checkRenewals();
      }, {
        scheduled: true,
        timezone: "UTC"
      });
      
      console.log('✅ Cron jobs scheduled for subscription renewals');
    });
  })
  .catch((error) => {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  });

export default app;

