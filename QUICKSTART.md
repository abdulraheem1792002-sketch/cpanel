# Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Step 1: Install Dependencies

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### Step 2: Set Up Environment Variables

#### Server (.env in server folder)
```bash
cd server
cp env.example .env
# Edit .env with your credentials
```

Minimum required:
- `MONGO_URI` (already provided)
- `STRIPE_SECRET_KEY` (get from Stripe Dashboard)
- `FRONTEND_URL` (default: http://localhost:5173)

#### Client (.env in client folder)
```bash
cd client
cp env.example .env
# Edit .env with your Stripe publishable key
```

Required:
- `VITE_STRIPE_PUBLISHABLE_KEY` (get from Stripe Dashboard)

### Step 3: Run the Application

**Terminal 1 - Server:**
```bash
cd server
npm run dev
```

**Terminal 2 - Client:**
```bash
cd client
npm run dev
```

### Step 4: Test the Application

1. Open http://localhost:5173
2. Navigate to Pricing page
3. Add products to cart
4. Proceed to checkout
5. Use Stripe test card: `4242 4242 4242 4242`
6. Complete payment
7. Check email (or console logs) for license key

## 📝 Notes

- **MongoDB**: Connection string is already configured
- **Stripe**: Use test mode keys for development
- **cPanel API**: Optional - mock licenses will be generated if not provided
- **Email**: Optional - license keys will be logged to console if not configured

## 🐛 Troubleshooting

- **Port already in use**: Change PORT in server/.env
- **MongoDB connection error**: Check connection string and network access
- **Stripe errors**: Verify API keys are correct and in test mode

