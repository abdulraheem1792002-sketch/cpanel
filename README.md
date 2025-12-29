# License Pal - cPanel License Management System

A full-stack web application for selling and managing cPanel licenses with automated monthly subscriptions, Stripe payment integration, and comprehensive admin controls.

---

## Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Tech Stack](#tech-stack)
4. [Project Structure](#project-structure)
5. [Installation & Setup](#installation--setup)
6. [Environment Variables](#environment-variables)
7. [How the System Works](#how-the-system-works)
8. [Security Features](#security-features)
9. [Database Models](#database-models)
10. [API Endpoints](#api-endpoints)
11. [Stripe Integration](#stripe-integration)
12. [Email System](#email-system)
13. [Subscription & Renewal System](#subscription--renewal-system)
14. [Admin Panel](#admin-panel)
15. [User Dashboard](#user-dashboard)
16. [Deployment](#deployment)

---

## Overview

License Pal is a complete license management platform that allows users to purchase cPanel licenses (Admin or Pro) as monthly subscriptions. Each license is bound to a specific IP address and automatically renews each month via Stripe.

### Key Highlights

- **All licenses are subscriptions** - Auto-renew monthly
- **Each license has a unique IP address** - Users can buy multiple licenses with different IPs
- **License keys stay the same** - Only payment renews, not the key
- **Automated email notifications** - Purchase confirmation, renewal reminders
- **Users can cancel & reactivate** - Full control from their dashboard
- **Admin can manage everything** - Full control via admin panel
- **Secure authentication** - Strong password requirements, rate limiting
- **Duplicate prevention** - Same license type cannot be purchased twice on same IP

---

## Features

### For Customers

#### Account & Security
- ✅ Secure signup with strong password requirements:
  - Minimum 8 characters
  - At least one uppercase letter (A-Z)
  - At least one lowercase letter (a-z)
  - At least one number (0-9)
  - At least one special character (!@#$%^&*...)
- ✅ Password strength indicator during signup
- ✅ Show/hide password toggle
- ✅ Terms of Service agreement required
- ✅ Rate limiting protection (5 signup attempts per 15 minutes)

#### Shopping & Checkout
- ✅ Browse and purchase cPanel licenses (Admin/Pro)
- ✅ Buy multiple licenses at once (each with unique IP)
- ✅ **Login required** to proceed to checkout
- ✅ Auto-redirect to checkout after login/signup
- ✅ **Duplicate prevention** - Cannot buy same license type on same IP
- ✅ **Upgrade/Downgrade allowed** - Can buy different license type on same IP

#### Dashboard & Management
- ✅ View all subscriptions and licenses
- ✅ Copy license keys easily
- ✅ Cancel subscription anytime (license active until period end)
- ✅ **Reactivate cancelled subscriptions**
- ✅ View order history
- ✅ Receive email notifications for purchases and renewals

### For Admins
- ✅ View all users, orders, licenses, and subscriptions
- ✅ Change subscription status (activate/cancel/expire)
- ✅ Reactivate cancelled licenses
- ✅ View revenue statistics
- ✅ Manage user roles

### Payment & Billing
- ✅ Secure Stripe checkout
- ✅ Automatic monthly billing
- ✅ 7-day, 3-day, and 1-day renewal reminders
- ✅ Automatic license suspension on payment failure

---

## Tech Stack

### Frontend
- **React 18** - UI library
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **React Router** - Navigation
- **Axios** - HTTP client

### Backend
- **Node.js** - Runtime
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **Stripe** - Payment processing
- **Nodemailer** - Email sending
- **JWT** - Authentication
- **bcryptjs** - Password hashing

---

## Project Structure

```
cpanel-license/
├── client/                     # Frontend React application
│   ├── src/
│   │   ├── components/         # Reusable components
│   │   │   ├── Navbar.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── ProductCard.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── AdminProtectedRoute.jsx
│   │   ├── context/            # React contexts
│   │   │   ├── AuthContext.jsx
│   │   │   └── CartContext.jsx
│   │   ├── pages/              # Page components
│   │   │   ├── Home.jsx
│   │   │   ├── Pricing.jsx
│   │   │   ├── Cart.jsx
│   │   │   ├── Checkout.jsx
│   │   │   ├── Success.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Signup.jsx
│   │   │   └── admin/          # Admin pages
│   │   │       ├── AdminDashboard.jsx
│   │   │       ├── AdminUsers.jsx
│   │   │       ├── AdminOrders.jsx
│   │   │       ├── AdminLicenses.jsx
│   │   │       └── AdminSubscriptions.jsx
│   │   ├── config/
│   │   │   └── api.js          # API configuration
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
│
├── server/                     # Backend Node.js application
│   ├── models/                 # Mongoose models
│   │   ├── User.js
│   │   ├── Order.js
│   │   ├── License.js
│   │   └── Subscription.js
│   ├── routes/                 # API routes
│   │   ├── authRoutes.js       # Login, signup, password change
│   │   ├── checkoutRoutes.js   # Create checkout session
│   │   ├── webhookRoutes.js    # Stripe webhook handler
│   │   ├── licenseRoutes.js    # License verification
│   │   ├── subscriptionRoutes.js # Cancel, reactivate
│   │   ├── dashboardRoutes.js  # User dashboard data
│   │   ├── adminRoutes.js      # Admin operations
│   │   └── productRoutes.js    # Product listings
│   ├── services/               # Business logic
│   │   ├── cpanelService.js    # License generation
│   │   ├── emailService.js     # Email sending
│   │   └── renewalService.js   # Subscription renewals
│   ├── middleware/
│   │   └── auth.js             # Authentication middleware
│   ├── server.js               # Main server file
│   └── package.json
│
└── README.md
```

---

## Installation & Setup

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Stripe account
- Email service (SMTP)

### 1. Clone the Repository
```bash
git clone <repository-url>
cd cpanel-license
```

### 2. Install Dependencies

**Backend:**
```bash
cd server
npm install
```

**Frontend:**
```bash
cd client
npm install
```

### 3. Configure Environment Variables

Create `.env` files in both `server/` and `client/` directories (see [Environment Variables](#environment-variables)).

### 4. Start Development Servers

**Backend (runs on port 5000):**
```bash
cd server
npm run dev
```

**Frontend (runs on port 5173):**
```bash
cd client
npm run dev
```

### 5. Set Up Stripe Webhook (for local development)

Use ngrok to expose your local server:
```bash
ngrok http 5000
```

Then add the ngrok URL to your Stripe webhook settings:
- URL: `https://your-ngrok-url.ngrok.io/api/webhook`
- Events: `checkout.session.completed`, `invoice.payment_succeeded`, `invoice.payment_failed`, `customer.subscription.deleted`

---

## Environment Variables

### Server (.env)

```env
# Server
PORT=5000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb://localhost:27017/licensepal
# Or MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/licensepal

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this

# Stripe
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
STRIPE_ADMIN_PRICE_ID=price_xxx  # For subscription reactivation
STRIPE_PRO_PRICE_ID=price_xxx    # For subscription reactivation

# Frontend URL (for redirects)
FRONTEND_URL=http://localhost:5173

# Email (SMTP)
EMAIL_HOST=smtp.office365.com
EMAIL_PORT=587
EMAIL_USER=your-email@domain.com
EMAIL_PASS=your-email-password
```

### Client (.env)

```env
VITE_API_URL=http://localhost:5000
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key
```

---

## How the System Works

### Complete User Journey

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           COMPLETE USER JOURNEY                              │
└─────────────────────────────────────────────────────────────────────────────┘

1. BROWSE PRODUCTS (/pricing)
   └── View Admin and Pro licenses with pricing

2. ADD TO CART
   └── Select licenses and quantities
   └── View cart summary

3. PROCEED TO CHECKOUT
   └── If NOT logged in → Redirect to /login?redirect=/checkout
   └── If logged in → Continue to checkout page

4. LOGIN OR SIGNUP (if needed)
   ├── Signup requires:
   │   ├── Email address
   │   ├── Strong password (8+ chars, uppercase, lowercase, number, special char)
   │   └── Agree to Terms of Service
   └── After auth → Auto-redirect back to checkout

5. CHECKOUT PAGE (/checkout)
   ├── Email pre-filled from account
   ├── Enter UNIQUE IP address for EACH license
   ├── System checks for duplicate licenses:
   │   ├── ✅ Different product on same IP → Allowed (upgrade/downgrade)
   │   ├── ✅ Same product on different IP → Allowed
   │   └── ❌ Same product on same IP → Blocked (already exists)
   └── Click "Subscribe"

6. STRIPE CHECKOUT
   └── Secure payment page
   └── Enter card details
   └── Complete payment

7. WEBHOOK PROCESSES PAYMENT
   └── Creates Subscription records
   └── Generates unique License Keys
   └── Creates License records
   └── Sends confirmation email

8. SUCCESS PAGE (/success)
   └── Payment confirmation
   └── "Go to Dashboard" button → View license keys
   └── Check email for license details

9. USER DASHBOARD (/dashboard)
   ├── Subscriptions Tab:
   │   ├── View all subscriptions
   │   ├── See license keys, IPs, billing dates
   │   ├── Cancel subscription (active until period end)
   │   └── Reactivate cancelled subscriptions
   ├── Licenses Tab:
   │   └── View all license keys with status
   └── Orders Tab:
       └── View order history
```

### Purchase Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         PURCHASE FLOW                                │
└─────────────────────────────────────────────────────────────────────┘

User adds licenses to cart
        │
        ▼
Click "Proceed to Checkout"
        │
        ▼
┌───────────────────┐
│ Is user logged in?│
└───────────────────┘
        │
   No ──┴── Yes
   │        │
   ▼        │
/login      │
   │        │
   ▼        │
Login/Signup│
   │        │
   ▼        │
Redirect ◄──┘
        │
        ▼
Checkout Page
        │
        ▼
Enter IP for each license
        │
        ▼
┌─────────────────────────┐
│ Check duplicate license │
│ (same product + same IP)│
└─────────────────────────┘
        │
  Found─┴─ Not Found
   │           │
   ▼           ▼
Error      Continue
Message         │
                ▼
        Stripe Checkout
                │
                ▼
        Payment Success
                │
                ▼
        Webhook Handler
                │
        ┌───────┴───────┐
        ▼               ▼
   Create           Generate
 Subscription      License Key
        │               │
        └───────┬───────┘
                │
                ▼
        Send Email
                │
                ▼
        Success Page
                │
                ▼
          Dashboard
```

### Monthly Renewal Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                      MONTHLY RENEWAL FLOW                            │
└─────────────────────────────────────────────────────────────────────┘

DAY 1 OF BILLING CYCLE
└── Subscription created, license generated

7 DAYS BEFORE RENEWAL
└── Renewal reminder email sent
└── "Your card will be charged on [date]"

3 DAYS BEFORE RENEWAL
└── Warning email sent

1 DAY BEFORE RENEWAL
└── Final warning email sent

RENEWAL DATE
└── Stripe automatically charges card
    │
    ├── SUCCESS
    │   └── Subscription period extended
    │   └── License stays ACTIVE (same key)
    │   └── No email sent (user already has key)
    │
    └── FAILURE
        └── Subscription marked as "past_due"
        └── After grace period: License SUSPENDED
        └── User/Admin can reactivate
```

### Cancellation & Reactivation Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                  CANCELLATION & REACTIVATION FLOW                    │
└─────────────────────────────────────────────────────────────────────┘

USER CLICKS "CANCEL SUBSCRIPTION"
        │
        ▼
Subscription marked: cancelAtPeriodEnd = true
        │
        ▼
Stripe subscription set to cancel at period end
        │
        ▼
License STAYS ACTIVE until period ends
        │
        ▼
┌─────────────────────────────────────┐
│ User can REACTIVATE before period   │
│ ends by clicking "Reactivate"       │
│                                     │
│ → Removes cancel flag               │
│ → Continues auto-renewal            │
└─────────────────────────────────────┘
        │
        ▼ (if not reactivated)
        │
AT PERIOD END
        │
        ▼
Subscription status: "cancelled"
License status: "suspended"
        │
        ▼
┌─────────────────────────────────────┐
│ User can still REACTIVATE           │
│ (creates new Stripe subscription)   │
│                                     │
│ → Charged immediately               │
│ → License reactivated               │
│ → New billing cycle starts          │
└─────────────────────────────────────┘
```

---

## Security Features

### Password Requirements

All passwords must meet these requirements:
- ✅ Minimum 8 characters
- ✅ At least one uppercase letter (A-Z)
- ✅ At least one lowercase letter (a-z)
- ✅ At least one number (0-9)
- ✅ At least one special character (!@#$%^&*()_+-=[]{}|;':",./<>?)

### Rate Limiting

Protection against brute force attacks:
- **Signup**: Maximum 5 attempts per 15 minutes per IP
- **Login**: Maximum 10 attempts per 15 minutes per IP

### Authentication Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                     AUTHENTICATION SECURITY                          │
└─────────────────────────────────────────────────────────────────────┘

SIGNUP
├── Email validation (format check)
├── Password validation (8+ chars, uppercase, lowercase, number, special)
├── Rate limiting (5 attempts/15 min)
├── Terms of Service agreement required
├── Password hashed with bcrypt (10 salt rounds)
└── JWT token issued (30 day expiry)

LOGIN
├── Rate limiting (10 attempts/15 min)
├── Email normalized to lowercase
├── Password compared with bcrypt
├── Generic error message (no user enumeration)
└── JWT token issued (30 day expiry)

PROTECTED ROUTES
├── JWT token required in Authorization header
├── Token verified on each request
└── User role checked for admin routes
```

### Duplicate License Prevention

```
┌─────────────────────────────────────────────────────────────────────┐
│                    DUPLICATE LICENSE RULES                           │
└─────────────────────────────────────────────────────────────────────┘

✅ ALLOWED:
   • User has Admin license on IP 1.1.1.1
     → Can buy Pro license on IP 1.1.1.1 (upgrade/downgrade)
   
   • User has Admin license on IP 1.1.1.1
     → Can buy Admin license on IP 2.2.2.2 (different IP)

❌ BLOCKED:
   • User has Admin license on IP 1.1.1.1
     → Cannot buy Admin license on IP 1.1.1.1 (duplicate)
   
   Reason: Existing license auto-renews, no need to repurchase
```

### Additional Security Measures

- **JWT Tokens** - 30-day expiry, stored in localStorage
- **Password Hashing** - bcrypt with 10 salt rounds
- **Stripe Webhook Verification** - Signature verification required
- **Admin Routes** - Protected by auth middleware + admin role check
- **CORS** - Configured for frontend origin only
- **Input Validation** - IP address format, email format validation
- **Checkout Protection** - Requires authentication to access

---

## Database Models

### User Model
```javascript
{
  email: String (unique, lowercase, required),
  password: String (hashed, min 8 chars, required),
  name: String,
  role: 'user' | 'admin' (default: 'user'),
  emailVerified: Boolean (default: false),
  createdAt: Date,
  updatedAt: Date
}
```

### Order Model
```javascript
{
  userEmail: String (lowercase, required),
  product: 'admin' | 'pro' (required),
  amount: Number (required),
  licenseKey: String,
  paymentStatus: 'pending' | 'completed' | 'failed',
  stripeSessionId: String,
  stripePaymentIntentId: String,
  ipAddress: String (required),
  licenseIndex: Number,
  emailSent: Boolean,
  emailSentAt: Date,
  emailError: String,
  createdAt: Date,
  updatedAt: Date
}
```

### License Model
```javascript
{
  licenseKey: String (unique, required),
  product: 'admin' | 'pro' (required),
  orderId: ObjectId (ref: Order, required),
  status: 'active' | 'suspended' | 'expired',
  ipAddress: String (required),
  createdAt: Date,
  updatedAt: Date
}
```

### Subscription Model
```javascript
{
  userEmail: String (lowercase, indexed, required),
  product: 'admin' | 'pro' (required),
  amount: Number (required),
  licenseKey: String,
  licenseId: ObjectId (ref: License),
  ipAddress: String (required),
  paymentMethod: 'automatic' | 'manual',
  status: 'active' | 'past_due' | 'cancelled' | 'expired',
  stripeSubscriptionId: String (indexed),
  stripeCustomerId: String,
  stripePaymentMethodId: String,
  startDate: Date,
  currentPeriodStart: Date,
  currentPeriodEnd: Date,
  nextBillingDate: Date,
  purchaseDay: Number (1-31),
  reminder7DaysSent: Boolean,
  reminder3DaysSent: Boolean,
  reminder1DaySent: Boolean,
  canceledAt: Date,
  cancelAtPeriodEnd: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

---

## API Endpoints

### Authentication
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/signup` | Register new user | No |
| POST | `/api/auth/login` | Login user | No |
| GET | `/api/auth/me` | Get current user | Yes |
| POST | `/api/auth/change-password` | Change password | Yes |

### Checkout
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/create-checkout-session` | Create Stripe checkout | No* |

*Email required, duplicate license check performed

### Webhook
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/webhook` | Stripe webhook handler | Stripe Signature |

### Dashboard (User)
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/dashboard/licenses` | Get user's licenses | Yes |
| GET | `/api/dashboard/subscriptions` | Get user's subscriptions | Yes |
| GET | `/api/dashboard/orders` | Get user's orders | Yes |
| GET | `/api/dashboard/stats` | Get user's stats | Yes |

### Subscriptions
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/subscription/:id` | Get subscription details | No |
| POST | `/api/subscription/cancel/:id` | Cancel subscription | Yes |
| POST | `/api/subscription/reactivate/:id` | Reactivate subscription | Yes |

### Admin
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/admin/stats` | Dashboard statistics | Admin |
| GET | `/api/admin/users` | List all users | Admin |
| GET | `/api/admin/users/:id` | Get user details | Admin |
| PUT | `/api/admin/users/:id/role` | Update user role | Admin |
| GET | `/api/admin/orders` | List all orders | Admin |
| PUT | `/api/admin/orders/:id/status` | Update order status | Admin |
| GET | `/api/admin/licenses` | List all licenses | Admin |
| PUT | `/api/admin/licenses/:id/status` | Update license status | Admin |
| GET | `/api/admin/subscriptions` | List all subscriptions | Admin |
| PUT | `/api/admin/subscriptions/:id/status` | Update subscription status | Admin |

### Products
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/products` | Get available products | No |

---

## Stripe Integration

### Webhook Events Handled

| Event | Action |
|-------|--------|
| `checkout.session.completed` | Create subscriptions, generate licenses, send email |
| `invoice.payment_succeeded` | Extend subscription period, keep license active |
| `invoice.payment_failed` | Mark subscription as past_due |
| `customer.subscription.deleted` | Expire subscription, suspend license |

### Checkout Session Configuration

```javascript
{
  mode: 'subscription',
  payment_method_types: ['card'],
  customer_email: 'user@example.com',
  line_items: [
    {
      price_data: {
        currency: 'usd',
        product_data: {
          name: 'Admin License',
          description: 'cPanel Admin License - IP: 192.168.1.1'
        },
        recurring: { interval: 'month' },
        unit_amount: 1500 // $15.00
      },
      quantity: 1
    }
  ],
  metadata: {
    userEmail: 'user@example.com',
    licenseDetails: JSON.stringify([...])
  }
}
```

---

## Email System

### Email Types

| Email | When Sent | Content |
|-------|-----------|---------|
| **Purchase Confirmation** | After successful payment | All license keys, IPs, prices, total |
| **7-Day Reminder** | 7 days before renewal | Reminder that card will be charged |
| **3-Day Warning** | 3 days before renewal | Urgent reminder |
| **1-Day Warning** | 1 day before renewal | Final warning |

### Email Configuration

```env
EMAIL_HOST=smtp.office365.com  # Or your SMTP host
EMAIL_PORT=587
EMAIL_USER=your-email@domain.com
EMAIL_PASS=your-password
```

### Purchase Email Example

```
Subject: Your cPanel Licenses - License Pal

Order Summary: 3 licenses
Total: $45.00/month (auto-renews monthly)

License 1: Admin
  License Key: CPANEL-ADMIN-ABC123-XYZ789
  Bound IP Address: 192.168.1.1
  Price: $15.00/mo

License 2: Admin  
  License Key: CPANEL-ADMIN-DEF456-UVW012
  Bound IP Address: 192.168.1.2
  Price: $15.00/mo

License 3: Pro
  License Key: CPANEL-PRO-GHI789-RST345
  Bound IP Address: 10.0.0.1
  Price: $15.00/mo

View your licenses: https://licensepal.co/dashboard
```

---

## Subscription & Renewal System

### Subscription States

| Status | Description | User Can |
|--------|-------------|----------|
| `active` | Subscription is active, license works | Cancel |
| `active` + `cancelAtPeriodEnd` | Set to cancel, still active | Reactivate |
| `past_due` | Payment failed, grace period | Update payment |
| `cancelled` | Subscription ended | Reactivate (new subscription) |
| `expired` | Subscription ended, license suspended | Reactivate (new subscription) |

### License States

| Status | Description |
|--------|-------------|
| `active` | License is valid and working |
| `suspended` | License suspended (payment failed/cancelled) |
| `expired` | License no longer valid |

### Reactivation Options

**Option 1: Before Period Ends (Cancel Pending)**
- User clicks "Reactivate"
- Removes `cancelAtPeriodEnd` flag
- Subscription continues normally
- No immediate charge

**Option 2: After Cancellation (Fully Cancelled)**
- User clicks "Reactivate Subscription"
- Creates new Stripe subscription
- Immediate charge applied
- License reactivated
- New billing cycle starts

---

## Admin Panel

### Dashboard (`/admin/dashboard`)
- Total users, orders, licenses, subscriptions
- Total revenue and recent revenue (30 days)
- Active vs expired counts
- Quick links to management pages

### Users Management (`/admin/users`)
- List all users with search
- View user details (orders, licenses, subscriptions)
- Promote user to admin

### Orders Management (`/admin/orders`)
- List all orders with filters
- View order details
- Update payment status

### Licenses Management (`/admin/licenses`)
- List all licenses with filters
- Update license status (active/suspended/expired)

### Subscriptions Management (`/admin/subscriptions`)
- List all subscriptions with filters
- Change status - When changed to "active", license is also reactivated
- Reactivate cancelled subscriptions

---

## User Dashboard

### Subscriptions Tab
- View all active and cancelled subscriptions
- See license key, IP address, amount
- View next payment date
- **Cancel subscription button** - Cancels at period end
- **Reactivate button** - For cancelled subscriptions

### Licenses Tab
- View all license keys
- See status (active/suspended)
- IP address binding
- Copy license key

### Orders Tab
- Order history
- Payment status
- License keys

---

## Deployment

### Frontend (Netlify)

1. Build the frontend:
```bash
cd client
npm run build
```

2. Deploy to Netlify:
- Connect GitHub repository
- Build command: `npm run build`
- Publish directory: `dist`
- Add environment variables: `VITE_API_URL`, `VITE_STRIPE_PUBLISHABLE_KEY`

### Backend (Azure App Service / Heroku / Railway)

1. Set all environment variables
2. Deploy server folder
3. Ensure MongoDB connection
4. Set up Stripe webhook URL

### Webhook Configuration

After deployment, update Stripe webhook URL:
1. Go to Stripe Dashboard → Developers → Webhooks
2. Add endpoint: `https://your-api-url.com/api/webhook`
3. Select events:
   - `checkout.session.completed`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
   - `customer.subscription.deleted`
4. Copy webhook secret to `STRIPE_WEBHOOK_SECRET`

---

## Troubleshooting

### Common Issues

#### Webhook Not Receiving Events
1. Check ngrok is running (development)
2. Verify webhook URL in Stripe dashboard
3. Check `STRIPE_WEBHOOK_SECRET` is correct
4. Ensure raw body is preserved for signature verification

#### Emails Not Sending
1. Verify `EMAIL_USER` and `EMAIL_PASS` are set
2. Check SMTP host and port
3. For Office365: Enable SMTP AUTH in admin
4. Check spam folder

#### License Not Generated
1. Check webhook logs for errors
2. Verify MongoDB connection
3. Check `cpanelService.js` for errors

#### "Already have active license" Error
- User is trying to buy the same license type on same IP
- Solution: Cancel existing subscription first, or use different IP, or buy different license type

#### Login Required at Checkout
- This is by design - users must be logged in to purchase
- After login, they are automatically redirected back to checkout

---

## API Response Formats

### Success Response
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error description",
  "errors": ["Detailed error 1", "Detailed error 2"]
}
```

---

## License

MIT License - See LICENSE file for details.

---

## Support

For issues and feature requests, please open a GitHub issue or contact support@licensepal.co
