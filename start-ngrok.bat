@echo off
echo ========================================
echo Starting ngrok for Stripe Webhook Testing
echo ========================================
echo.
echo Make sure your server is running on port 5000 first!
echo.
pause
echo.
echo Starting ngrok...
ngrok http 5000

