# Google Sign-In Fix Documentation

## Issues Fixed

### 1. Cross-Origin-Opener-Policy (COOP) Error
**Problem**: `Cross-Origin-Opener-Policy policy would block the window.postMessage call`

**Solution**: Added COOP headers to both server and frontend:
- **Server** (`server/server.js`): Added middleware to set `Cross-Origin-Opener-Policy: same-origin-allow-popups`
- **Frontend** (`client/staticwebapp.config.json`): Added global headers for COOP and COEP

### 2. 401 Unauthorized Error
**Problem**: Backend returning 401 when posting to `/api/auth/google`

**Solution**: 
- Improved error handling and logging in `server/routes/authRoutes.js`
- Added validation for Google Client ID configuration
- Better error messages for debugging

### 3. Error Handling Improvements
- Added error callback to Google Sign-In initialization
- Improved error messages in the frontend
- Added detailed logging in the backend

## Changes Made

### Server Changes (`server/server.js`)
```javascript
// Added security headers middleware
app.use((req, res, next) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('Cross-Origin-Embedder-Policy', 'unsafe-none');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  next();
});
```

### Frontend Changes (`client/staticwebapp.config.json`)
```json
{
  "globalHeaders": {
    "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
    "Cross-Origin-Embedder-Policy": "unsafe-none"
  }
}
```

### Login Component (`client/src/pages/Login.jsx`)
- Added error callback to Google Sign-In initialization
- Improved error handling for credential responses

### Auth Routes (`server/routes/authRoutes.js`)
- Added Google Client ID validation
- Improved error logging and messages
- Better error responses for debugging

## Additional Configuration Required

### Google Cloud Console Setup
Ensure your Google OAuth 2.0 Client ID is properly configured:

1. **Authorized JavaScript origins** must include:
   - `https://zealous-rock-0501fcf0f.1.azurestaticapps.net`
   - `https://www.cpanelforless.com`
   - `https://cpanelforless.com`
   - `http://localhost:5173` (for development)

2. **Authorized redirect URIs** (if using redirect flow):
   - Same as above

3. **Verify Client IDs match**:
   - Frontend: `VITE_GOOGLE_CLIENT_ID` (in Azure Static Web App environment variables)
   - Backend: `GOOGLE_CLIENT_ID` (in Azure App Service environment variables)
   - Both must be the same Client ID from Google Cloud Console

### Environment Variables

#### Frontend (Azure Static Web App)
- `VITE_GOOGLE_CLIENT_ID`: Your Google OAuth Client ID

#### Backend (Azure App Service)
- `GOOGLE_CLIENT_ID`: Same Google OAuth Client ID as frontend
- `FRONTEND_URL`: Comma-separated list of frontend URLs

## Testing

After deploying these changes:

1. Clear browser cache and cookies
2. Test Google Sign-In on the live app
3. Check browser console for any remaining errors
4. Check server logs for detailed error messages if issues persist

## Troubleshooting

### If 401 error persists:
1. Verify `GOOGLE_CLIENT_ID` is set correctly in Azure App Service
2. Verify `VITE_GOOGLE_CLIENT_ID` is set correctly in Azure Static Web App
3. Ensure both Client IDs match in Google Cloud Console
4. Check that authorized origins include your live domain

### If COOP error persists:
1. Verify headers are being set (check Network tab in browser DevTools)
2. Ensure `staticwebapp.config.json` is deployed correctly
3. Clear browser cache and try again

### If CORS errors occur:
1. Verify `FRONTEND_URL` includes your live frontend URL
2. Check server logs for CORS warnings
3. Ensure the frontend origin is in the allowed list

## Deployment Notes

1. **Server**: Redeploy the backend to Azure App Service
2. **Frontend**: Redeploy the frontend to Azure Static Web Apps
3. **Configuration**: Verify environment variables are set correctly in both services

