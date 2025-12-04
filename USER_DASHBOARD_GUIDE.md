# User Dashboard & Authentication Guide

## Overview

The system now includes:
- **User authentication** (signup/login)
- **User dashboard** to view licenses and subscriptions
- **Dynamic billing dates** based on purchase date

## Dynamic Billing Dates

### How It Works

- **Purchase Date = Due Date**: When a user purchases a license on the 12th, their due date is the 12th of each month
- **Billing Date**: Automatically calculated as 7 days before the due date
- **Example**: 
  - Purchase on January 12th → Due date: February 12th → Billing date: February 5th
  - Purchase on January 31st → Due date: February 28th/29th (last day of month) → Billing date: February 21st/22nd

### Edge Cases Handled

- **Month-end dates (29th, 30th, 31st)**: Automatically adjusted to last day of month if next month has fewer days
- **Leap years**: February 29th handled correctly

## Authentication System

### User Model

Users can sign up with:
- Email (unique, required)
- Password (minimum 6 characters)
- Name (optional)

### API Endpoints

#### Sign Up
```
POST /api/auth/signup
Body: {
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe" (optional)
}
Response: {
  "success": true,
  "token": "jwt-token",
  "user": { ... }
}
```

#### Login
```
POST /api/auth/login
Body: {
  "email": "user@example.com",
  "password": "password123"
}
Response: {
  "success": true,
  "token": "jwt-token",
  "user": { ... }
}
```

#### Get Current User
```
GET /api/auth/me
Headers: {
  "Authorization": "Bearer jwt-token"
}
Response: {
  "success": true,
  "user": { ... }
}
```

#### Change Password
```
POST /api/auth/change-password
Headers: {
  "Authorization": "Bearer jwt-token"
}
Body: {
  "currentPassword": "old-password",
  "newPassword": "new-password"
}
```

## Dashboard API

All dashboard endpoints require authentication (Bearer token in header).

### Get All Licenses
```
GET /api/dashboard/licenses
Headers: {
  "Authorization": "Bearer jwt-token"
}
Response: {
  "success": true,
  "licenses": [
    {
      "id": "...",
      "licenseKey": "CPANEL-ADMIN-...",
      "product": "admin",
      "status": "active",
      "ipAddress": "192.168.1.1",
      "createdAt": "2024-01-12",
      "expiresAt": "2024-02-12",
      "isSubscription": true,
      "subscriptionId": "...",
      "nextBillingDate": "2024-02-05",
      "paymentMethod": "automatic"
    }
  ]
}
```

### Get Subscriptions
```
GET /api/dashboard/subscriptions
Headers: {
  "Authorization": "Bearer jwt-token"
}
Response: {
  "success": true,
  "subscriptions": [
    {
      "id": "...",
      "product": "admin",
      "amount": 29.99,
      "status": "active",
      "licenseKey": "...",
      "ipAddress": "192.168.1.1",
      "paymentMethod": "automatic",
      "currentPeriodStart": "2024-01-12",
      "currentPeriodEnd": "2024-02-12",
      "nextBillingDate": "2024-02-05",
      "purchaseDay": 12,
      "cancelAtPeriodEnd": false
    }
  ]
}
```

### Get Orders
```
GET /api/dashboard/orders
Headers: {
  "Authorization": "Bearer jwt-token"
}
Response: {
  "success": true,
  "orders": [
    {
      "id": "...",
      "product": "admin",
      "amount": 29.99,
      "paymentStatus": "completed",
      "licenseKey": "...",
      "ipAddress": "192.168.1.1",
      "createdAt": "2024-01-12",
      "emailSent": true
    }
  ]
}
```

### Get Dashboard Statistics
```
GET /api/dashboard/stats
Headers: {
  "Authorization": "Bearer jwt-token"
}
Response: {
  "success": true,
  "stats": {
    "activeSubscriptions": 2,
    "totalOrders": 5,
    "activeLicenses": 2
  }
}
```

## Frontend Integration

### 1. Authentication Pages

Create login and signup pages:

```jsx
// Login.jsx
const [email, setEmail] = useState('');
const [password, setPassword] = useState('');

const handleLogin = async (e) => {
  e.preventDefault();
  const response = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  
  const data = await response.json();
  if (data.success) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    // Redirect to dashboard
  }
};
```

### 2. Protected Routes

Create a protected route component:

```jsx
// ProtectedRoute.jsx
import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  
  if (!token) {
    return <Navigate to="/login" />;
  }
  
  return children;
};
```

### 3. Dashboard Page

```jsx
// Dashboard.jsx
const [licenses, setLicenses] = useState([]);
const [subscriptions, setSubscriptions] = useState([]);

useEffect(() => {
  const token = localStorage.getItem('token');
  
  // Fetch licenses
  fetch('http://localhost:5000/api/dashboard/licenses', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        setLicenses(data.licenses);
      }
    });
  
  // Fetch subscriptions
  fetch('http://localhost:5000/api/dashboard/subscriptions', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        setSubscriptions(data.subscriptions);
      }
    });
}, []);

return (
  <div>
    <h1>My Dashboard</h1>
    
    <h2>My Licenses</h2>
    {licenses.map(license => (
      <div key={license.id}>
        <p>License: {license.licenseKey}</p>
        <p>Product: {license.product}</p>
        <p>Status: {license.status}</p>
        {license.isSubscription && (
          <p>Next Billing: {new Date(license.nextBillingDate).toLocaleDateString()}</p>
        )}
      </div>
    ))}
    
    <h2>My Subscriptions</h2>
    {subscriptions.map(sub => (
      <div key={sub.id}>
        <p>Product: {sub.product}</p>
        <p>Status: {sub.status}</p>
        <p>Due Date: {new Date(sub.currentPeriodEnd).toLocaleDateString()}</p>
        <p>Next Billing: {new Date(sub.nextBillingDate).toLocaleDateString()}</p>
      </div>
    ))}
  </div>
);
```

### 4. Link Purchases to User Account

Update checkout to optionally link to user account:

```jsx
// In checkout, if user is logged in
const checkoutData = {
  items: cartItems,
  userEmail: user?.email || emailInput, // Use logged-in user's email
  ipAddress: ipAddress,
  paymentMethod: paymentMethod,
  isSubscription: isSubscription,
  userId: user?.id // Optional: link to user account
};
```

## Environment Variables

Add to `server/.env`:

```env
JWT_SECRET=your-super-secret-jwt-key-change-in-production
```

**Important**: Use a strong, random secret in production!

## Security Notes

1. **JWT Tokens**: 
   - Tokens expire after 30 days
   - Store tokens securely (httpOnly cookies recommended for production)
   - Never expose JWT_SECRET in client-side code

2. **Password Security**:
   - Passwords are hashed with bcrypt (salt rounds: 10)
   - Minimum 6 characters required
   - Consider adding password strength requirements

3. **Email Verification**:
   - Email verification field exists but not yet implemented
   - Can be added later for additional security

## Testing

### Test Signup
```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","name":"Test User"}'
```

### Test Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

### Test Dashboard (with token)
```bash
curl http://localhost:5000/api/dashboard/licenses \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## Next Steps

1. ✅ Install dependencies: `npm install` (bcryptjs, jsonwebtoken)
2. ✅ Add `JWT_SECRET` to `.env`
3. ✅ Create frontend login/signup pages
4. ✅ Create dashboard page
5. ✅ Add protected routes
6. ✅ Link purchases to user accounts (optional)

For subscription management, see [SUBSCRIPTION_SYSTEM.md](./SUBSCRIPTION_SYSTEM.md)

