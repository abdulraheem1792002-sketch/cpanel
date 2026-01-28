# Google Ads Conversion Tracking - Technical Report

## Executive Summary
We have implemented Google Ads conversion tracking using gtag.js in our React SPA (Single Page Application). The base tag is installed and configured, but conversions are not being recorded. This document outlines our implementation and identifies potential issues for Google's review.

---

## 1. Current Implementation Status

### ✅ What's Working:
1. **Google Tag (gtag.js) Base Installation**
   - Google Ads tag ID: `AW-17875182782`
   - Properly installed in `<head>` section of `index.html`
   - Tag loads asynchronously as per Google's best practices
   - DataLayer initialized correctly

2. **Conversion Event Implementation**
   - Conversion event fires on successful purchase completion
   - Located in: `client/src/pages/Success.jsx`
   - Event fires when user lands on `/success?session_id={CHECKOUT_SESSION_ID}` page
   - Includes transaction value, currency (USD), and transaction_id

3. **Technical Architecture**
   - React SPA with client-side routing
   - Stripe Checkout integration
   - Post-purchase redirect to success page
   - Environment variable configuration for conversion label

### ⚠️ Potential Issues:

1. **Missing Conversion Label**
   - Environment variable `VITE_GOOGLE_ADS_CONVERSION_LABEL` may not be configured
   - Code checks for this variable and silently fails if missing (line 69-73 in Success.jsx)
   - This is the most likely cause of conversions not being tracked

2. **SPA Routing Considerations**
   - React Router handles client-side navigation
   - Google tag loads on initial page load
   - Conversion fires on route change (not full page reload)
   - May need verification that gtag.js handles SPA navigation correctly

3. **Timing Issues**
   - Conversion fires after async transaction amount fetch
   - Retry logic in place if gtag not loaded (500ms delay)
   - Fallback value used if transaction amount unavailable

---

## 2. Technical Implementation Details

### File: `client/index.html` (Lines 51-63)
```html
<!-- Google tag (gtag.js) - Google Ads Conversion Tracking -->
<script async src="https://www.googletagmanager.com/gtag/js?id=AW-17875182782"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'AW-17875182782', {
    'send_page_view': true,
    'page_path': window.location.pathname,
    'page_location': window.location.href
  });
</script>
```

**Status:** ✅ Correctly implemented in `<head>` section

---

### File: `client/src/pages/Success.jsx` (Lines 63-117)
```javascript
const fireConversion = (value) => {
  if (conversionFiredRef.current) return // Prevent duplicates

  const conversionLabel = import.meta.env.VITE_GOOGLE_ADS_CONVERSION_LABEL
  const googleAdsId = 'AW-17875182782'

  if (!conversionLabel) {
    // Silently fails if label not configured
    return
  }

  const isGtagLoaded = typeof window.gtag === 'function'
  
  if (!isGtagLoaded) {
    setTimeout(() => fireConversion(value), 500) // Retry
    return
  }

  window.gtag('event', 'conversion', {
    'send_to': `${googleAdsId}/${conversionLabel}`,
    'value': value,
    'currency': 'USD',
    'transaction_id': sessionId || ''
  })
}
```

**Status:** ✅ Code structure is correct, but requires conversion label

---

## 3. Conversion Flow

```
User completes Stripe Checkout
    ↓
Redirected to: /success?session_id={CHECKOUT_SESSION_ID}
    ↓
Success.jsx component mounts
    ↓
useEffect hook triggers
    ↓
Checks for conversion label (VITE_GOOGLE_ADS_CONVERSION_LABEL)
    ↓
If label exists → Fires gtag('event', 'conversion', {...})
    ↓
If label missing → Silently fails (no error shown)
```

---

## 4. Environment Configuration

### Required Environment Variable:
```env
VITE_GOOGLE_ADS_CONVERSION_LABEL=your-conversion-label
```

**Location:** `client/.env` (not committed to git)

**Current Status:** ⚠️ Unknown - needs verification

**Note:** In Vite, environment variables must be prefixed with `VITE_` to be accessible in client-side code.

---

## 5. Questions for Google Team

1. **Conversion Label Setup:**
   - We have the Google Ads account ID (`AW-17875182782`)
   - Do we need to create a conversion action in Google Ads first?
   - Where exactly do we find the conversion label after creating the action?
   - Should the label be the full path (e.g., `AW-17875182782/AbC-dEfGhIjKlMnOpQrStUvWxYz`) or just the suffix?

2. **SPA Compatibility:**
   - Is gtag.js fully compatible with React SPAs?
   - Do we need any additional configuration for client-side routing?
   - Should we use Google Tag Manager instead for SPAs?

3. **Testing & Verification:**
   - How can we test conversion tracking in development?
   - What tools can we use to verify the conversion event is firing?
   - Are there any browser console logs we should look for?

4. **Event Timing:**
   - Is it acceptable to fire the conversion event after an async API call?
   - Should the conversion fire immediately on page load or wait for transaction data?

5. **Production Deployment:**
   - Are there any special considerations for Azure Static Web Apps?
   - Should environment variables be set in the hosting platform's configuration?

---

## 6. Files to Share with Google Team

### Primary Files:
1. **`client/index.html`** - Google tag installation
2. **`client/src/pages/Success.jsx`** - Conversion event implementation
3. **`client/env.example`** - Environment variable documentation

### Supporting Files (if needed):
4. **`client/src/config/api.js`** - API configuration
5. **`server/routes/checkoutRoutes.js`** - Checkout flow (shows redirect URL)

---

## 7. Debugging Information

### What We Can Verify:
- ✅ Google tag script loads (visible in Network tab)
- ✅ `window.gtag` function exists
- ✅ `window.dataLayer` is initialized
- ⚠️ Conversion label environment variable (needs verification)
- ⚠️ Conversion event firing (needs verification with label)

### Browser Console Checks:
```javascript
// Check if gtag is loaded
typeof window.gtag === 'function' // Should return 'function'

// Check dataLayer
window.dataLayer // Should show array with events

// Check environment variable (in development)
import.meta.env.VITE_GOOGLE_ADS_CONVERSION_LABEL // Should show label or undefined
```

---

## 8. Next Steps

1. **Verify Conversion Action Setup:**
   - Confirm conversion action exists in Google Ads
   - Obtain the conversion label
   - Add to environment variables

2. **Test Implementation:**
   - Add conversion label to `.env` file
   - Test in development with test transaction
   - Verify event fires in browser console
   - Check Google Ads for test conversion

3. **Production Deployment:**
   - Ensure environment variable is set in production
   - Verify conversion tracking in live environment
   - Monitor Google Ads for conversions

---

## 9. Professional Statement for Google Team

> "We have implemented Google Ads conversion tracking following Google's documentation. The base gtag.js tag (ID: AW-17875182782) is correctly installed in our application's HTML head section. We've implemented the conversion event to fire on our post-purchase success page using the standard gtag('event', 'conversion') method with proper transaction data.
>
> However, we're not seeing conversions being recorded. Our implementation uses environment variables for the conversion label, which may not be properly configured. We'd like to verify:
> 1. The correct process for obtaining the conversion label from Google Ads
> 2. Whether our SPA architecture requires any special considerations
> 3. Best practices for testing and verifying conversion tracking
>
> We're using a React SPA with Stripe Checkout, and conversions should fire when users complete a purchase and are redirected to our success page. We have the technical implementation in place and need guidance on the configuration and verification steps."

---

## 10. Technical Stack

- **Frontend:** React 18 with Vite
- **Routing:** React Router v6
- **Payment:** Stripe Checkout
- **Hosting:** Azure Static Web Apps
- **Build Tool:** Vite (environment variables prefixed with `VITE_`)

---

**Document Prepared:** For Google Ads Support Meeting
**Date:** [Current Date]
**Contact:** [Your Contact Information]

