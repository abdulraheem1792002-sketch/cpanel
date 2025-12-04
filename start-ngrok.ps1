Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Starting ngrok for Stripe Webhook Testing" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Make sure your server is running on port 5000 first!" -ForegroundColor Yellow
Write-Host ""
Write-Host "Starting ngrok..." -ForegroundColor Green
Write-Host ""

# Check if ngrok is available
try {
    ngrok http 5000
} catch {
    Write-Host "Error: ngrok not found!" -ForegroundColor Red
    Write-Host "Please install ngrok first:" -ForegroundColor Yellow
    Write-Host "1. Download from https://ngrok.com/download" -ForegroundColor Yellow
    Write-Host "2. Or use: choco install ngrok" -ForegroundColor Yellow
    pause
}

