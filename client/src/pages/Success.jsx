import { useEffect, useState, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import api from '../config/api'

const Success = () => {
  const [searchParams] = useSearchParams()
  const sessionId = searchParams.get('session_id')
  const { clearCart } = useCart()
  const { isAuthenticated } = useAuth()
  const [loading, setLoading] = useState(true)
  const [transactionAmount, setTransactionAmount] = useState(null)
  const conversionFiredRef = useRef(false) // Prevent duplicate conversions
  const cartClearedRef = useRef(false) // Prevent clearing cart multiple times
  const [gtagStatus, setGtagStatus] = useState({
    loaded: false,
    conversionLabel: null,
    conversionFired: false,
    error: null
  })

  // Fetch transaction amount from backend (optional - will use fallback if fails)
  useEffect(() => {
    const fetchTransactionAmount = async () => {
      if (!sessionId) {
        setLoading(false)
        return
      }

      // Use public endpoint that doesn't require authentication
      // This works even if user isn't authenticated yet after Stripe redirect
      try {
        const response = await api.get(`/api/checkout/session/${sessionId}/amount`)
        if (response.data.success) {
          setTransactionAmount(response.data.totalAmount)
        }
      } catch (error) {
        // Silently fail - we'll use fallback value
        // This endpoint should work without auth, but if it fails, we use fallback
        if (process.env.NODE_ENV === 'development' || window.location.search.includes('debug=true')) {
          console.warn('⚠️ Could not fetch transaction amount:', error.response?.status || error.message)
        }
      } finally {
        setLoading(false)
      }
    }

    fetchTransactionAmount()
  }, [sessionId])

  // Clear cart once and fire conversion
  useEffect(() => {
    if (!sessionId) {
      setLoading(false)
      return
    }

    // Clear cart only once
    if (!cartClearedRef.current) {
      clearCart()
      cartClearedRef.current = true
    }

    // Fire conversion tracking
    const fireConversion = (value) => {
      if (conversionFiredRef.current) return // Already fired

      const conversionLabel = import.meta.env.VITE_GOOGLE_ADS_CONVERSION_LABEL
      const googleAdsId = 'AW-17875182782'

      if (!conversionLabel) {
        const isDebugMode = window.location.search.includes('debug=true')
        if (process.env.NODE_ENV === 'development' || isDebugMode) {
          console.warn('⚠️ Google Ads conversion label not configured')
          console.warn('⚠️ Set VITE_GOOGLE_ADS_CONVERSION_LABEL in your .env file')
        }
        return
      }

      const isGtagLoaded = typeof window.gtag === 'function'
      
      if (!isGtagLoaded) {
        // Retry after a short delay
        setTimeout(() => fireConversion(value), 500)
        return
      }

      try {
        const sendToValue = `${googleAdsId}/${conversionLabel}`
        const isDebugMode = window.location.search.includes('debug=true')
        
        if (process.env.NODE_ENV === 'development' || isDebugMode) {
          console.log('🚀 Firing Google Ads Conversion:', {
            send_to: sendToValue,
            value: value,
            currency: 'USD',
            transaction_id: sessionId
          })
        }

        window.gtag('event', 'conversion', {
          'send_to': sendToValue,
          'value': value,
          'currency': 'USD', // Matches Stripe checkout currency
          'transaction_id': sessionId || ''
        })

        conversionFiredRef.current = true
        setGtagStatus(prev => ({
          ...prev,
          loaded: true,
          conversionLabel: conversionLabel,
          conversionFired: true
        }))
      } catch (error) {
        console.error('❌ Error firing conversion:', error)
        setGtagStatus(prev => ({
          ...prev,
          error: error.message
        }))
      }
    }

    // Fire conversion with actual amount if available, otherwise wait a bit then use fallback
    if (transactionAmount !== null) {
      // We have the actual amount - fire immediately
      fireConversion(transactionAmount)
    } else {
      // Wait a bit for amount to load, then fire with fallback
      const timeout = setTimeout(() => {
        if (!conversionFiredRef.current) {
          fireConversion(1.0)
        }
      }, 2000)
      return () => clearTimeout(timeout)
    }
  }, [sessionId, transactionAmount]) // Removed clearCart from dependencies to prevent infinite loop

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

        {/* Google Ads Conversion Tracking Status (Development/Testing) */}
        {(process.env.NODE_ENV === 'development' || window.location.search.includes('debug=true')) && (
          <div className={`rounded-lg p-4 mb-6 text-left ${
            gtagStatus.conversionFired 
              ? 'bg-green-50 border border-green-200' 
              : gtagStatus.error 
              ? 'bg-red-50 border border-red-200' 
              : 'bg-yellow-50 border border-yellow-200'
          }`}>
            <h3 className="font-semibold mb-2 text-sm">
              🔍 Google Ads Conversion Tracking Status
            </h3>
            <div className="text-xs space-y-1">
              <p>
                <strong>Google Tag (gtag.js):</strong>{' '}
                {gtagStatus.loaded ? (
                  <span className="text-green-600">✅ Loaded</span>
                ) : (
                  <span className="text-red-600">❌ Not Loaded</span>
                )}
              </p>
              <p>
                <strong>Conversion Label:</strong>{' '}
                {gtagStatus.conversionLabel ? (
                  <span className="text-green-600">{gtagStatus.conversionLabel}</span>
                ) : (
                  <span className="text-red-600">❌ Not Set (Check .env file)</span>
                )}
              </p>
              <p>
                <strong>Conversion Fired:</strong>{' '}
                {gtagStatus.conversionFired ? (
                  <span className="text-green-600">✅ Yes</span>
                ) : (
                  <span className="text-yellow-600">⏳ Waiting...</span>
                )}
              </p>
              {gtagStatus.error && (
                <p className="text-red-600">
                  <strong>Error:</strong> {gtagStatus.error}
                </p>
              )}
            </div>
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

