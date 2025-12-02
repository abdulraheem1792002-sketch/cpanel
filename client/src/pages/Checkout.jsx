import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import api from '../config/api'

const Checkout = () => {
  const navigate = useNavigate()
  const { cart, getTotalPrice } = useCart()
  const [email, setEmail] = useState('')
  const [ipAddress, setIpAddress] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (cart.length === 0) {
      navigate('/pricing')
    }
  }, [cart, navigate])

  // Validate IP address format (IPv4)
  const validateIP = (ip) => {
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
    return ipRegex.test(ip)
  }

  const handleCheckout = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (!email) {
      setError('Please enter your email address')
      setLoading(false)
      return
    }

    if (!ipAddress) {
      setError('Please enter your server IP address')
      setLoading(false)
      return
    }

    if (!validateIP(ipAddress)) {
      setError('Please enter a valid IPv4 address (e.g., 192.168.1.1)')
      setLoading(false)
      return
    }

    try {
      const response = await api.post('/api/create-checkout-session', {
        items: cart,
        userEmail: email,
        ipAddress: ipAddress.trim()
      })

      if (response.data.success && response.data.url) {
        // Redirect to Stripe Checkout
        window.location.href = response.data.url
      } else {
        setError('Failed to create checkout session')
        setLoading(false)
      }
    } catch (err) {
      console.error('Checkout error:', err)
      const errorMessage = err.response?.data?.message || err.response?.data?.error || err.message || 'An error occurred during checkout'
      setError(errorMessage)
      setLoading(false)
      
      // Log full error for debugging
      if (err.response) {
        console.error('Server response:', err.response.data)
      }
    }
  }

  if (cart.length === 0) {
    return null
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-4xl font-bold mb-8">Checkout</h1>

      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
        {cart.map((item) => (
          <div key={item.id} className="flex justify-between py-2 border-b last:border-b-0">
            <span>{item.name} x {item.quantity}</span>
            <span className="font-semibold">${(item.price * item.quantity).toFixed(2)}</span>
          </div>
        ))}
        <div className="flex justify-between mt-4 pt-4 border-t">
          <span className="text-xl font-semibold">Total:</span>
          <span className="text-2xl font-bold text-primary">${getTotalPrice().toFixed(2)}</span>
        </div>
      </div>

      <form onSubmit={handleCheckout} className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Payment Information</h2>
        
        <div className="mb-4">
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
            Email Address
          </label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            placeholder="your@email.com"
          />
          <p className="text-sm text-gray-500 mt-1">
            Your license key will be sent to this email address
          </p>
        </div>

        <div className="mb-4">
          <label htmlFor="ipAddress" className="block text-sm font-medium text-gray-700 mb-2">
            Server IP Address <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="ipAddress"
            value={ipAddress}
            onChange={(e) => setIpAddress(e.target.value)}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            placeholder="192.168.1.1"
            pattern="^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$"
          />
          <p className="text-sm text-gray-500 mt-1">
            Enter the public IPv4 address of the server where cPanel will be installed. This is required for license activation.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-start space-x-3">
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              width="24" 
              height="24" 
              viewBox="0 0 24 24" 
              className="flex-shrink-0 mt-0.5 text-blue-700"
            >
              <path 
                fill="currentColor" 
                d="M5 21V9h3V7q0-1.671 1.165-2.835Q10.329 3 12 3t2.836 1.165T16 7v2h3v12zm7-4.5q.633 0 1.066-.434q.434-.433.434-1.066t-.434-1.066T12 13.5t-1.066.434Q10.5 14.367 10.5 15t.434 1.066q.433.434 1.066.434M9 9h6V7q0-1.25-.875-2.125T12 4t-2.125.875T9 7z"
              />
            </svg>
            <p className="text-sm text-blue-800">
              <strong>Secure Payment:</strong> You will be redirected to Stripe's secure checkout 
              page to complete your payment. We accept all major credit cards.
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-primary text-white py-3 px-6 rounded-lg font-semibold hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Processing...' : 'Proceed to Payment'}
        </button>
      </form>
    </div>
  )
}

export default Checkout

