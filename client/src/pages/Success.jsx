import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useCart } from '../context/CartContext'

const Success = () => {
  const [searchParams] = useSearchParams()
  const sessionId = searchParams.get('session_id')
  const { clearCart } = useCart()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Clear cart after successful payment
    if (sessionId) {
      clearCart()
      setLoading(false)
      
      // Google Ads Conversion Tracking - Simple Image Pixel Method
       const conversionId = import.meta.env.VITE_GOOGLE_ADS_CONVERSION_ID
      const conversionLabel = import.meta.env.VITE_GOOGLE_ADS_CONVERSION_LABEL
      
      if (conversionId && conversionLabel) {
        // Create invisible image pixel to track conversion
        const img = document.createElement('img')
        img.src = `https://www.googleadservices.com/pagead/conversion/${conversionId}/?label=${conversionLabel}&guid=ON&script=0`
        img.width = 1
        img.height = 1
        img.style.display = 'none'
        document.body.appendChild(img)
        
        console.log('✅ Google Ads conversion tracked')
      }
    } else {
      setLoading(false)
    }
  }, [sessionId, clearCart])

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center">
        <p className="text-gray-600">Processing...</p>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center">
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="mb-6">
          <svg
            className="w-20 h-20 text-green-500 mx-auto mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>

        <h1 className="text-4xl font-bold mb-4 text-primary">Payment Successful!</h1>
        <p className="text-gray-600 mb-6 text-lg">
          Thank you for your purchase. Your cPanel license has been generated and sent to your email address.
        </p>

        {sessionId && (
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <p className="text-sm text-gray-600">
              <strong>Session ID:</strong> {sessionId}
            </p>
          </div>
        )}

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-left">
          <h3 className="font-semibold text-blue-900 mb-2">What's Next?</h3>
          <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
            <li>Go to your dashboard to view and copy your license key</li>
            <li>Use the license key to activate your cPanel license</li>
            <li>A copy of your license key has also been sent to your email</li>
            <li>Contact support if you need any assistance</li>
          </ul>
        </div>

        {/* Primary CTA - Go to Dashboard */}
        <div className="mb-6">
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-3 bg-green-600 text-white px-10 py-4 rounded-lg font-semibold hover:bg-green-700 transition-colors text-lg shadow-lg hover:shadow-xl"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
            Go to Dashboard to Get Your License Key
          </Link>
          <p className="text-sm text-gray-500 mt-2">
            View all your licenses, copy license keys, and manage your subscriptions
          </p>
        </div>

        <div className="border-t border-gray-200 pt-6">
          <p className="text-sm text-gray-500 mb-4">Or continue exploring</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/pricing"
              className="inline-block border-2 border-primary text-primary px-8 py-3 rounded-lg font-semibold hover:bg-primary hover:text-white transition-colors"
            >
              Browse More Products
            </Link>
            <Link
              to="/"
              className="inline-block border-2 border-gray-300 text-gray-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Success

