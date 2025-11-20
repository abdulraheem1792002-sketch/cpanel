# License Pal - cPanel License Sales Platform

A complete full-stack MERN (MongoDB, Express, React, Node.js) application for selling cPanel licenses with automated payment processing, license generation, and email delivery.

## 📖 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Complete Function Documentation](#complete-function-documentation)
  - [Frontend Components](#frontend-components)
  - [Frontend Pages](#frontend-pages)
  - [Frontend Context](#frontend-context)
  - [Backend Routes](#backend-routes)
  - [Backend Services](#backend-services)
  - [Database Models](#database-models)
- [Installation & Setup](#installation--setup)
- [API Documentation](#api-documentation)
- [Application Flow](#application-flow)
- [Troubleshooting](#troubleshooting)

---

## 🎯 Overview

**License Pal** is an e-commerce platform specifically designed for selling cPanel licenses. The application handles the complete sales cycle from product display to license delivery:

1. **Product Display**: Shows Admin ($24.99/mo) and Pro ($37.99/mo) license options
2. **Shopping Cart**: Manages user selections with quantity controls
3. **Payment Processing**: Secure checkout via Stripe
4. **License Generation**: Automatically creates license keys via cPanel Partner API
5. **Order Management**: Tracks all transactions in MongoDB
6. **Email Delivery**: Sends license keys to customers automatically

---

## ✨ Features

### Frontend Features
- 🏠 **Home Page**: Welcome page with feature highlights, testimonials slider, FAQ accordion
- 📄 **About Page**: Company information with animated sections
- 📞 **Contact Page**: Contact form and business information
- 💰 **Pricing Page**: Product cards with feature comparison
- 🛒 **Shopping Cart**: Add, remove, and update quantities
- 💳 **Checkout**: Secure payment form with Stripe integration
- ✅ **Success Page**: Order confirmation and next steps

### Backend Features
- 🔐 **RESTful API**: Clean API endpoints for all operations
- 💳 **Stripe Integration**: Secure payment processing
- 🔑 **License Generation**: cPanel API integration with mock fallback
- 📧 **Email Service**: Automated license key delivery
- 📊 **Order Tracking**: Complete order history in MongoDB
- 🔔 **Webhook Handling**: Real-time payment confirmation

---

## 🛠️ Tech Stack

### Frontend
- **React 18**: UI library
- **Vite**: Build tool and dev server
- **React Router DOM**: Client-side routing
- **Tailwind CSS**: Utility-first CSS framework
- **Axios**: HTTP client for API calls
- **Stripe.js**: Stripe payment integration (`@stripe/react-stripe-js`, `@stripe/stripe-js`)
- **Context API**: State management for cart

### Backend
- **Node.js**: JavaScript runtime
- **Express**: Web framework
- **MongoDB**: NoSQL database
- **Mongoose**: MongoDB object modeling
- **Stripe**: Payment processing SDK
- **Axios**: HTTP client for external APIs
- **Nodemailer**: Email sending service
- **dotenv**: Environment variable management
- **CORS**: Cross-origin resource sharing

---

## 📁 Project Structure

```
cpanel license/
│
├── server/                          # Backend application
│   ├── models/                      # Database models
│   │   ├── Order.js                 # Order schema
│   │   └── License.js               # License schema
│   │
│   ├── routes/                      # API route handlers
│   │   ├── productRoutes.js        # Product endpoints
│   │   ├── checkoutRoutes.js       # Checkout endpoints
│   │   ├── licenseRoutes.js        # License endpoints
│   │   └── webhookRoutes.js        # Stripe webhook handler
│   │
│   ├── services/                    # Business logic services
│   │   ├── cpanelService.js        # cPanel API integration
│   │   └── emailService.js         # Email sending service
│   │
│   ├── server.js                    # Main server file
│   ├── package.json                 # Server dependencies
│   └── env.example                  # Environment variables template
│
├── client/                          # Frontend application
│   ├── src/
│   │   ├── components/             # Reusable React components
│   │   │   ├── Navbar.jsx          # Navigation bar
│   │   │   ├── Footer.jsx          # Footer component
│   │   │   └── ProductCard.jsx     # Product display card
│   │   │
│   │   ├── pages/                  # Page components
│   │   │   ├── Home.jsx            # Landing page
│   │   │   ├── About.jsx           # About page
│   │   │   ├── Contact.jsx         # Contact form page
│   │   │   ├── Pricing.jsx         # Products/pricing page
│   │   │   ├── Cart.jsx            # Shopping cart page
│   │   │   ├── Checkout.jsx        # Checkout form page
│   │   │   └── Success.jsx         # Payment success page
│   │   │
│   │   ├── context/                # React Context providers
│   │   │   └── CartContext.jsx      # Cart state management
│   │   │
│   │   ├── assets/                 # Static assets
│   │   │   ├── images/             # Image files
│   │   │   └── logos/              # Logo files
│   │   │
│   │   ├── App.jsx                 # Main app component
│   │   ├── main.jsx                # React entry point
│   │   └── index.css               # Global styles
│   │
│   ├── public/                      # Public assets
│   │   └── 4.png                    # Favicon
│   │
│   ├── index.html                   # HTML template
│   ├── vite.config.js               # Vite configuration
│   ├── tailwind.config.js           # Tailwind CSS configuration
│   └── package.json                 # Client dependencies
│
├── README.md                        # This file
├── QUICKSTART.md                   # Quick setup guide
└── TROUBLESHOOTING.md              # Common issues and solutions
```

---

## 📚 Complete Function Documentation

### Frontend Components

#### `client/src/components/Navbar.jsx`

**Purpose**: Fixed navigation bar with responsive mobile menu and cart icon

**Functions**:

1. **`Navbar()`** - Main component
   - **State**:
     - `isMobileMenuOpen` (boolean): Controls mobile menu visibility
   - **Hooks Used**:
     - `useLocation()`: Gets current route path
     - `useCart()`: Accesses cart context
   - **Functions**:
     - `isActive(path)`: Checks if a route is currently active
       - **Parameters**: `path` (string) - Route path to check
       - **Returns**: `boolean` - True if path matches current location
     - `toggleMobileMenu()`: Toggles mobile menu open/closed
       - **Returns**: `void`
     - `closeMobileMenu()`: Closes mobile menu
       - **Returns**: `void`
   - **Features**:
     - Fixed positioning at top of page
     - Responsive design (mobile/desktop)
     - Cart badge showing item count
     - Active route highlighting
     - Logo display with responsive sizing

#### `client/src/components/Footer.jsx`

**Purpose**: Footer component with links and company information

**Functions**:

1. **`Footer()`** - Main component
   - **Returns**: JSX footer element
   - **Features**:
     - Logo display (inverted for dark background)
     - Quick links navigation
     - Product links
     - Contact information
     - Copyright notice

#### `client/src/components/ProductCard.jsx`

**Purpose**: Reusable product card component for displaying license options

**Functions**:

1. **`ProductCard({ product })`** - Product card component
   - **Props**:
     - `product` (object): Product data object
       - `id` (string): Product ID ('admin' or 'pro')
       - `name` (string): Product name
       - `price` (number): Product price
       - `accountLimit` (string): Account limit description
       - `description` (string): Product description
       - `features` (object): Features object with `included` and `excluded` arrays
   - **Functions**:
     - `handleAddToCart()`: Adds product to cart
       - **Returns**: `void`
       - **Uses**: `addToCart()` from CartContext
   - **Features**:
     - Displays product information
     - Shows included/excluded features with icons
     - "Add to Cart" button
     - Different styling for Admin vs Pro products

---

### Frontend Pages

#### `client/src/pages/Home.jsx`

**Purpose**: Landing page with hero section, features, testimonials, and FAQ

**Functions**:

1. **`Home()`** - Main component
   - **State**:
     - `currentSlide` (number): Current testimonial slide index
     - `openFaq` (number | null): Index of open FAQ item
   - **Hooks Used**:
     - `useState`: Manages slider and FAQ state
     - `useEffect`: Auto-plays testimonial slider
   - **Functions**:
     - `nextSlide()`: Moves to next testimonial
       - **Returns**: `void`
     - `prevSlide()`: Moves to previous testimonial
       - **Returns**: `void`
     - `goToSlide(index)`: Jumps to specific slide
       - **Parameters**: `index` (number) - Slide index
       - **Returns**: `void`
   - **Features**:
     - Hero section with banner image
     - Stats section
     - How It Works section
     - Benefits section with SVG icons
     - Testimonials slider with auto-play
     - FAQ accordion
     - CTA section

#### `client/src/pages/About.jsx`

**Purpose**: About page with company information and animated sections

**Functions**:

1. **`About()`** - Main component
   - **State**:
     - `isVisible` (array): Tracks visibility of sections for scroll animations
     - `sectionsRef` (ref): References to section elements
   - **Hooks Used**:
     - `useState`: Manages section visibility
     - `useRef`: Stores section references
     - `useEffect`: Sets up Intersection Observer for scroll animations
   - **Features**:
     - Hero section with banner image
     - Scroll-triggered animations
     - Who We Are section
     - Our Mission section
     - What We Offer section with SVG icons
     - Why Choose Us section with gradient cards

#### `client/src/pages/Pricing.jsx`

**Purpose**: Displays available products with pricing information

**Functions**:

1. **`Pricing()`** - Main component
   - **State**:
     - `products` (array): List of products
     - `loading` (boolean): Loading state
   - **Hooks Used**:
     - `useState`: Manages products and loading state
     - `useEffect`: Fetches products on mount
   - **Functions**:
     - `fetchProducts()`: Fetches products from API
       - **Returns**: `Promise<void>`
       - **API Call**: `GET /api/products`
   - **Features**:
     - Displays product cards
     - Loading state
     - Error handling

#### `client/src/pages/Cart.jsx`

**Purpose**: Shopping cart page with item management

**Functions**:

1. **`Cart()`** - Main component
   - **Hooks Used**:
     - `useCart()`: Accesses cart context
   - **Features**:
     - Displays cart items
     - Quantity controls (+/- buttons)
     - Remove item functionality
     - Total price calculation
     - Empty cart state
     - Navigation to checkout or continue shopping

#### `client/src/pages/Checkout.jsx`

**Purpose**: Checkout page with email input and Stripe integration

**Functions**:

1. **`Checkout()`** - Main component
   - **State**:
     - `email` (string): User email address
     - `loading` (boolean): Loading state during checkout
     - `error` (string): Error message
   - **Hooks Used**:
     - `useState`: Manages form state
     - `useEffect`: Redirects if cart is empty
     - `useNavigate`: Navigation hook
     - `useCart()`: Accesses cart context
   - **Functions**:
     - `handleCheckout(e)`: Handles checkout form submission
       - **Parameters**: `e` (Event) - Form submit event
       - **Returns**: `Promise<void>`
       - **API Call**: `POST /api/create-checkout-session`
       - **Flow**:
         1. Validates email
         2. Creates checkout session
         3. Redirects to Stripe Checkout
   - **Features**:
     - Order summary display
     - Email input validation
     - Error handling
     - Loading state
     - Secure payment information

#### `client/src/pages/Success.jsx`

**Purpose**: Payment success confirmation page

**Functions**:

1. **`Success()`** - Main component
   - **State**:
     - `loading` (boolean): Loading state
   - **Hooks Used**:
     - `useState`: Manages loading state
     - `useSearchParams`: Gets session ID from URL
     - `useCart()`: Accesses cart context
     - `useEffect`: Clears cart on successful payment
   - **Features**:
     - Success message
     - Session ID display
     - Next steps information
     - Navigation links

#### `client/src/pages/Contact.jsx`

**Purpose**: Contact page with contact form (if implemented)

**Note**: Contact page implementation may vary. Check the actual file for specific functions.

---

### Frontend Context

#### `client/src/context/CartContext.jsx`

**Purpose**: Global cart state management using React Context API

**Exports**:

1. **`CartProvider({ children })`** - Context provider component
   - **Props**: `children` (ReactNode) - Child components
   - **State**:
     - `cart` (array): Array of cart items
       - Initialized from `localStorage` if available
   - **Hooks Used**:
     - `useState`: Manages cart state
     - `useEffect`: Persists cart to localStorage
   - **Functions Provided**:
     - `addToCart(product)`: Adds product to cart or increments quantity
       - **Parameters**: `product` (object) - Product object
       - **Returns**: `void`
       - **Logic**: 
         - If product exists in cart, increment quantity
         - Otherwise, add new item with quantity 1
     - `removeFromCart(productId)`: Removes item from cart
       - **Parameters**: `productId` (string) - Product ID to remove
       - **Returns**: `void`
     - `updateQuantity(productId, quantity)`: Updates item quantity
       - **Parameters**: 
         - `productId` (string) - Product ID
         - `quantity` (number) - New quantity
       - **Returns**: `void`
       - **Logic**: If quantity <= 0, removes item from cart
     - `clearCart()`: Empties the cart
       - **Returns**: `void`
     - `getTotalPrice()`: Calculates total cart price
       - **Returns**: `number` - Total price
       - **Formula**: Sum of (item.price * item.quantity) for all items
     - `getTotalItems()`: Counts total items in cart
       - **Returns**: `number` - Total item count
       - **Formula**: Sum of item.quantity for all items
   - **Persistence**: Cart is saved to `localStorage` with key `'licensePalCart'`

2. **`useCart()`** - Custom hook to access cart context
   - **Returns**: Cart context value object
   - **Throws**: Error if used outside CartProvider
   - **Usage**: `const { cart, addToCart, removeFromCart } = useCart()`

---

### Backend Routes

#### `server/routes/productRoutes.js`

**Purpose**: Handles product-related API endpoints

**Routes**:

1. **`GET /api/products`** - Get all products
   - **Handler**: `router.get('/', (req, res) => { ... })`
   - **Response**:
```json
{
  "success": true,
  "products": [
    {
      "id": "admin",
      "name": "Admin",
           "price": 24.99,
      "accountLimit": "Up to 5 Accounts",
      "description": "...",
      "features": {
        "included": [...],
        "excluded": [...]
      }
    },
    {
      "id": "pro",
      "name": "Pro",
           "price": 37.99,
      ...
    }
  ]
}
```
   - **Error Response**:
     ```json
     {
       "success": false,
       "message": "Error fetching products",
       "error": "error message"
     }
     ```

2. **`GET /api/products/:id`** - Get single product by ID
   - **Handler**: `router.get('/:id', (req, res) => { ... })`
   - **Parameters**: 
     - `id` (string) - Product ID ('admin' or 'pro')
   - **Response**:
     ```json
     {
       "success": true,
       "product": { ... }
     }
     ```
   - **Error Response** (404):
     ```json
     {
       "success": false,
       "message": "Product not found"
     }
     ```

#### `server/routes/checkoutRoutes.js`

**Purpose**: Handles Stripe checkout session creation

**Routes**:

1. **`POST /api/create-checkout-session`** - Create Stripe checkout session
   - **Handler**: `router.post('/create-checkout-session', async (req, res) => { ... })`
   - **Request Body**:
```json
{
  "items": [
    {
      "id": "admin",
      "name": "Admin",
           "price": 24.99,
      "quantity": 1
    }
  ],
  "userEmail": "customer@example.com"
}
```
   - **Validation**:
     - Checks if Stripe is configured
     - Validates items array is not empty
     - Validates email format
     - Validates item prices
   - **Process**:
     1. Creates Stripe line items from cart items
     2. Creates Stripe checkout session
     3. Creates Order records in MongoDB (status: 'pending')
     4. Returns checkout URL
   - **Response**:
```json
{
  "success": true,
  "sessionId": "cs_test_...",
  "url": "https://checkout.stripe.com/..."
}
```
   - **Error Responses**:
     - 500: Stripe not configured
     - 400: Invalid items or email
     - 500: Stripe API error

#### `server/routes/webhookRoutes.js`

**Purpose**: Handles Stripe webhook events

**Routes**:

1. **`POST /api/webhook`** - Stripe webhook endpoint
   - **Handler**: `router.post('/', async (req, res) => { ... })`
   - **Headers**: 
     - `stripe-signature`: Webhook signature for verification
   - **Body**: Raw JSON from Stripe (handled as raw body)
   - **Process**:
     1. Verifies webhook signature (if webhook secret configured)
     2. Handles `checkout.session.completed` event:
        - Finds orders with matching session ID
        - Updates order status to 'completed'
        - Generates license key
        - Saves license to order
        - Sends email to customer
     3. Handles `payment_intent.succeeded` event (logs only)
     4. Returns success response
   - **Response**: `{ received: true }`
   - **Error Response**: `{ error: "error message" }`

#### `server/routes/licenseRoutes.js`

**Purpose**: Handles license generation endpoints

**Routes**:

1. **`POST /api/license/generate`** - Generate license manually
   - **Handler**: `router.post('/generate', async (req, res) => { ... })`
   - **Request Body**:
```json
{
  "product": "admin",
  "orderId": "507f1f77bcf86cd799439011",
  "userEmail": "customer@example.com"
}
```
   - **Validation**:
     - Checks if product and orderId are provided
     - Verifies order exists
     - Checks if license already generated
   - **Process**:
     1. Finds order by ID
     2. Generates license key
     3. Updates order with license key
     4. Returns license key
   - **Response**:
```json
{
  "success": true,
       "licenseKey": "CPANEL-ADMIN-...",
       "isMock": false,
       "message": "License generated successfully"
     }
     ```
   - **Error Responses**:
     - 400: Missing required fields
     - 404: Order not found
     - 500: License generation failed

---

### Backend Services

#### `server/services/cpanelService.js`

**Purpose**: Handles cPanel license generation via API or mock generation

**Exports**:

1. **`generateLicense(product, orderId)`** - Generate cPanel license
   - **Parameters**:
     - `product` (string): Product type ('admin' or 'pro')
     - `orderId` (ObjectId): MongoDB order ID
   - **Returns**: `Promise<object>`
     - **Success Response**:
       ```javascript
       {
         success: true,
         licenseKey: "CPANEL-ADMIN-...",
         license: LicenseDocument,
         isMock: false  // Only present if mock
       }
       ```
   - **Process**:
     1. Checks if `CPANEL_API_KEY` is configured
     2. If configured:
        - Makes POST request to `https://api.cpanel.net/partner/licenses`
        - Sends: `{ package: product, ip: 'auto', term: 'monthly' }`
        - Headers: `Authorization: Bearer {API_KEY}`
        - Extracts license key from response
        - Saves license to database
     3. If not configured or API fails:
        - Falls back to mock license generation
   - **Error Handling**: Falls back to mock on API failure

2. **`generateMockLicense(product, orderId)`** - Generate mock license (internal)
   - **Parameters**:
     - `product` (string): Product type
     - `orderId` (ObjectId): MongoDB order ID
   - **Returns**: `Promise<object>`
   - **Process**:
     1. Generates random string
     2. Creates license key: `CPANEL-{PRODUCT}-{RANDOM}-{TIMESTAMP}`
     3. Saves to database with status 'active'
   - **Format**: `CPANEL-ADMIN-XYZ789-123456`

#### `server/services/emailService.js`

**Purpose**: Handles email sending for license delivery

**Exports**:

1. **`sendLicenseEmail(userEmail, licenseKey, product, amount)`** - Send license email
   - **Parameters**:
     - `userEmail` (string): Customer email address
     - `licenseKey` (string): Generated license key
     - `product` (string): Product type ('admin' or 'pro')
     - `amount` (number): Order amount
   - **Returns**: `Promise<object>`
     - **Success Response**:
       ```javascript
       {
         success: true,
         messageId: "email message ID" or "console-log"
       }
       ```
   - **Process**:
     1. Checks if email credentials are configured
     2. If configured:
        - Creates Nodemailer transporter
        - Sends HTML email with license key
        - Includes product name and amount
     3. If not configured:
        - Logs email content to console
        - Returns success with 'console-log' messageId
   - **Email Content**:
     - HTML email with styled template
     - License key in highlighted box
     - Product information
     - Amount paid
     - Support information

2. **`createTransporter()`** - Create email transporter (internal)
   - **Returns**: `Nodemailer Transporter | null`
   - **Process**:
     - Checks for `EMAIL_USER` and `EMAIL_PASS` env variables
     - Creates transporter with SMTP settings
     - Returns null if not configured

---

### Database Models

#### `server/models/Order.js`

**Purpose**: Order schema for MongoDB

**Schema**:

```javascript
{
  userEmail: {
    type: String,
    required: true,
    trim: true
  },
  product: {
    type: String,
    required: true,
    enum: ['admin', 'pro']
  },
  amount: {
    type: Number,
    required: true
  },
  licenseKey: {
    type: String,
    default: null
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'completed', 'failed'],
    default: 'pending'
  },
  stripeSessionId: {
    type: String,
    default: null
  },
  stripePaymentIntentId: {
    type: String,
    default: null
  },
  date: {
    type: Date,
    default: Date.now
  },
  createdAt: Date,  // Auto-generated
  updatedAt: Date   // Auto-generated
}
```

**Methods**: Standard Mongoose methods (save, find, findById, etc.)

#### `server/models/License.js`

**Purpose**: License schema for MongoDB

**Schema**:

```javascript
{
  licenseKey: {
    type: String,
    required: true,
    unique: true
  },
  product: {
    type: String,
    required: true,
    enum: ['admin', 'pro']
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'suspended', 'expired'],
    default: 'active'
  },
  ipAddress: {
    type: String,
    default: 'auto'
  },
  createdAt: Date,  // Auto-generated
  updatedAt: Date   // Auto-generated
}
```

**Methods**: Standard Mongoose methods

---

### Main Server File

#### `server/server.js`

**Purpose**: Express server setup and configuration

**Functions**:

1. **Server Initialization**
   - Creates Express app
   - Sets up middleware (CORS, JSON parsing)
   - Configures routes
   - Connects to MongoDB
   - Starts server

2. **Middleware Setup**:
   - `cors()`: Allows frontend origin
   - `express.raw()`: For Stripe webhook (raw body)
   - `express.json()`: JSON body parser
   - `express.urlencoded()`: URL-encoded body parser

3. **Routes**:
   - `/api/products` → productRoutes
   - `/api` → checkoutRoutes
   - `/api/license` → licenseRoutes
   - `/api/webhook` → webhookRoutes
   - `/api/health` → Health check endpoint

4. **MongoDB Connection**:
   - Connects using `MONGO_URI` from environment
   - Logs success/error
   - Exits process on connection failure

5. **Server Start**:
   - Listens on `PORT` (default: 5000)
   - Logs server URL

---

### Main App File

#### `client/src/App.jsx`

**Purpose**: Main React application component with routing

**Functions**:

1. **`App()`** - Main component
   - **Returns**: JSX application structure
   - **Features**:
     - Wraps app in `CartProvider`
     - Wraps app in Stripe `Elements` provider
     - Sets up React Router
     - Defines all routes
     - Includes Navbar and Footer
     - Main content area with top padding for fixed navbar

2. **Routes Defined**:
   - `/` → Home
   - `/about` → About
   - `/contact` → Contact
   - `/pricing` → Pricing
   - `/cart` → Cart
   - `/checkout` → Checkout
   - `/success` → Success

3. **Stripe Setup**:
   - Loads Stripe with publishable key from env
   - Wraps app in `Elements` provider

---

## 🚀 Installation & Setup

### Prerequisites

- **Node.js** (v16 or higher)
- **MongoDB Atlas Account** (or local MongoDB)
- **Stripe Account** (for payments)
- **Git** (optional)

### Step 1: Install Dependencies

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### Step 2: Environment Configuration

#### Server Configuration (`server/.env`)

```env
# Server Port
PORT=5000

# MongoDB Connection
MONGO_URI=mongodb+srv://user:password@cluster.mongodb.net/licensepal

# Stripe Configuration (REQUIRED)
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here

# cPanel API (Optional - mock licenses if not provided)
CPANEL_API_KEY=your_cpanel_api_key_here

# Email Configuration (Optional - logs to console if not provided)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# Frontend URL (for CORS and redirects)
FRONTEND_URL=http://localhost:5173
```

#### Client Configuration (`client/.env`)

```env
# Stripe Publishable Key (REQUIRED)
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key_here
```

### Step 3: Running the Application

#### Development Mode

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```

Open browser: `http://localhost:5173`

#### Production Mode

```bash
# Build frontend
cd client
npm run build

# Start server
cd ../server
npm start
```

---

## 📡 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Endpoints

#### 1. Health Check
```
GET /api/health
```
**Response**: `{ status: 'OK', message: 'License Pal API is running' }`

#### 2. Get Products
```
GET /api/products
```
**Response**: See [productRoutes.js](#serverroutesproductroutesjs)

#### 3. Get Single Product
```
GET /api/products/:id
```
**Parameters**: `id` - Product ID ('admin' or 'pro')

#### 4. Create Checkout Session
```
POST /api/create-checkout-session
```
**Request/Response**: See [checkoutRoutes.js](#serverroutescheckoutroutesjs)

#### 5. Generate License
```
POST /api/license/generate
```
**Request/Response**: See [licenseRoutes.js](#serverrouteslicenseroutesjs)

#### 6. Stripe Webhook
```
POST /api/webhook
```
**Headers**: `stripe-signature` required
**Body**: Raw JSON from Stripe

---

## 🔄 Application Flow

### Complete User Journey

```
1. User visits website → Home page
2. Clicks "View Pricing" → Pricing page
3. Sees products (Admin & Pro) with features
4. Clicks "Add to Cart" → Product added to cart (localStorage)
5. Clicks cart icon → Cart page shows selected items
6. Clicks "Proceed to Checkout" → Checkout page
7. Enters email address → Required for license delivery
8. Clicks "Proceed to Payment" → Redirected to Stripe Checkout
9. Completes payment on Stripe → Redirected to Success page
10. Stripe sends webhook → Backend processes payment
11. Backend generates license → Via cPanel API (or mock)
12. Backend sends email → License key delivered to customer
13. Customer receives email → With license key and instructions
```

### Technical Flow

```
Frontend (React)
    ↓
User Action (Add to Cart)
    ↓
Cart Context (State Management)
    ↓
Checkout Request → Backend API
    ↓
Backend (Express)
    ↓
Creates Stripe Session → Stripe API
    ↓
Creates Order Record → MongoDB
    ↓
Returns Checkout URL → Frontend
    ↓
User Redirected → Stripe Checkout
    ↓
Payment Completed → Stripe Webhook
    ↓
Backend Receives Webhook
    ↓
Generates License → cPanel API
    ↓
Saves License → MongoDB
    ↓
Sends Email → Customer
```

---

## 🐛 Troubleshooting

### Common Issues

1. **Stripe not configured**: Set `STRIPE_SECRET_KEY` in `server/.env`
2. **MongoDB connection error**: Verify `MONGO_URI` in `server/.env`
3. **CORS errors**: Check `FRONTEND_URL` matches client URL
4. **Email not sending**: Configure email credentials or check console logs
5. **Port conflicts**: Change `PORT` in `server/.env`

For detailed troubleshooting, see `TROUBLESHOOTING.md`

---

## 📝 Environment Variables Reference

### Server (.env)

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `PORT` | No | Server port | `5000` |
| `MONGO_URI` | Yes | MongoDB connection string | `mongodb+srv://...` |
| `STRIPE_SECRET_KEY` | Yes | Stripe secret key | `sk_test_...` |
| `STRIPE_WEBHOOK_SECRET` | No | Stripe webhook secret | `whsec_...` |
| `CPANEL_API_KEY` | No | cPanel API key | `your_key` |
| `EMAIL_HOST` | No | SMTP host | `smtp.gmail.com` |
| `EMAIL_PORT` | No | SMTP port | `587` |
| `EMAIL_USER` | No | Email username | `your@email.com` |
| `EMAIL_PASS` | No | Email password | `app_password` |
| `FRONTEND_URL` | No | Frontend URL for CORS | `http://localhost:5173` |

### Client (.env)

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `VITE_STRIPE_PUBLISHABLE_KEY` | Yes | Stripe publishable key | `pk_test_...` |

---

## 🎓 Key Concepts

### React Context (Cart Management)
- **Why**: Share cart state across components without prop drilling
- **How**: `CartContext.jsx` creates context, `CartProvider` wraps app, components use `useCart()` hook
- **Storage**: Cart saved to `localStorage` for persistence

### Stripe Checkout Flow
1. **Session Creation**: Backend creates Stripe session
2. **Redirect**: User goes to Stripe's hosted checkout
3. **Payment**: User pays on Stripe's secure page
4. **Webhook**: Stripe notifies backend of payment
5. **Processing**: Backend generates license and sends email

### MongoDB Models
- **Order Model**: Tracks each purchase, links user email to product, stores payment status and license key
- **License Model**: Stores license details, links to order, tracks license status

### Error Handling
- **Frontend**: Try-catch blocks around API calls, error messages displayed to user
- **Backend**: Try-catch in all routes, specific error messages, detailed logging, graceful fallbacks

---

## 🚀 Next Steps / Enhancements

Potential improvements:
- [ ] User authentication (login/register)
- [ ] Order history page
- [ ] Admin dashboard
- [ ] Recurring subscriptions (monthly billing)
- [ ] Multiple payment methods
- [ ] License management dashboard
- [ ] Email templates customization
- [ ] Analytics and reporting
- [ ] Multi-language support
- [ ] Dark mode

---

## 📄 License

This project is licensed under the ISC License.

---

**Built with ❤️ using React, Node.js, Express, MongoDB, and Stripe**

*Last updated: 2024*
