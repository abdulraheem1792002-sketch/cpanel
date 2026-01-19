import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import api from '../config/api'

const Checkout = () => {
  const navigate = useNavigate()
  const { cart, getTotalPrice } = useCart()
  const { isAuthenticated, user, loading: authLoading } = useAuth()
  const [email, setEmail] = useState('')
  const [licenseDetails, setLicenseDetails] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login?redirect=/checkout')
    }
  }, [isAuthenticated, authLoading, navigate])

  // Pre-fill email from user account
  useEffect(() => {
    if (user?.email) {
      setEmail(user.email)
    }
  }, [user])

  // Generate license detail entries for each license in cart
  useEffect(() => {
    if (authLoading) return
    
    if (cart.length === 0) {
      navigate('/pricing')
      return
    }

    // Create an entry for each license (expanding quantities)
    const details = []
    cart.forEach((item) => {
      for (let i = 0; i < item.quantity; i++) {
        details.push({
          id: `${item.id}-${i}`,
          productId: item.id,
          productName: item.name,
          price: item.price,
          ipAddress: '',
          index: i + 1,
          totalOfType: item.quantity
        })
      }
    })
    setLicenseDetails(details)
  }, [cart, navigate])

  // Validate IP address format (IPv4)
  const validateIP = (ip) => {
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
    return ipRegex.test(ip)
  }

  const updateIpAddress = (licenseId, newIp) => {
    setLicenseDetails(prev =>
      prev.map(license =>
        license.id === licenseId ? { ...license, ipAddress: newIp } : license
      )
    )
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

    // Validate all IP addresses
    const emptyIPs = licenseDetails.filter(l => !l.ipAddress.trim())
    if (emptyIPs.length > 0) {
      setError('Please enter an IP address for each license')
      setLoading(false)
      return
    }

    const invalidIPs = licenseDetails.filter(l => !validateIP(l.ipAddress.trim()))
    if (invalidIPs.length > 0) {
      const invalidNames = invalidIPs.map(l => `${l.productName} #${l.index}`).join(', ')
      setError(`Invalid IP address format for: ${invalidNames}. Please use IPv4 format (e.g., 192.168.1.1)`)
      setLoading(false)
      return
    }

    // Check for duplicate IPs (each license should have a unique IP)
    const ips = licenseDetails.map(l => l.ipAddress.trim())
    const duplicates = ips.filter((ip, idx) => ips.indexOf(ip) !== idx)
    if (duplicates.length > 0) {
      setError('Each license must have a unique IP address. Duplicate IPs found: ' + [...new Set(duplicates)].join(', '))
      setLoading(false)
      return
    }

    try {
      // Build items array with individual IPs for each license
      const items = licenseDetails.map(license => ({
        id: license.productId,
        name: license.productName,
        price: license.price,
        quantity: 1,
        ipAddress: license.ipAddress.trim()
      }))

      const response = await api.post('/api/create-checkout-session', {
        items: items,
        userEmail: email,
        // Pass all license details for backend processing
        licenseDetails: licenseDetails.map(l => ({
          productId: l.productId,
          productName: l.productName,
          price: l.price,
          ipAddress: l.ipAddress.trim()
        }))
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

  // Show loading while checking auth
  if (authLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 text-center">
        <div className="animate-spin rounded-full h-10 w-10 sm:h-12 sm:w-12 border-b-2 border-primary mx-auto"></div>
        <p className="mt-4 text-sm sm:text-base text-gray-600">Loading...</p>
      </div>
    )
  }

  // Redirect handled by useEffect, but prevent flash
  if (!isAuthenticated) {
    return null
  }

  if (cart.length === 0 || licenseDetails.length === 0) {
    return null
  }

  // Group licenses by product for display
  const groupedByProduct = cart.map(item => ({
    ...item,
    licenses: licenseDetails.filter(l => l.productId === item.id)
  }))

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 md:py-12">
      <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-4 sm:mb-6 md:mb-8">Checkout</h1>

      <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-4 sm:mb-6">
        <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4">Order Summary</h2>
        {cart.map((item) => (
          <div key={item.id} className="flex flex-col sm:flex-row sm:justify-between sm:items-center py-2 sm:py-3 border-b last:border-b-0 gap-1 sm:gap-0">
            <span className="text-sm sm:text-base break-words">{item.name} x {item.quantity}</span>
            <span className="font-semibold text-sm sm:text-base">${(item.price * item.quantity).toFixed(2)}/mo</span>
          </div>
        ))}
        <div className="flex justify-between items-center mt-4 pt-4 border-t">
          <span className="text-lg sm:text-xl font-semibold">Total:</span>
          <span className="text-xl sm:text-2xl md:text-3xl font-bold text-primary">${getTotalPrice().toFixed(2)}/mo</span>
        </div>
        <p className="text-xs sm:text-sm text-gray-500 mt-2">All licenses are subscriptions that renew monthly</p>
      </div>

      <form onSubmit={handleCheckout} className="bg-white rounded-lg shadow-md p-4 sm:p-6">
        <h2 className="text-lg sm:text-xl font-semibold mb-4 sm:mb-6">License Configuration</h2>
        
        <div className="mb-4 sm:mb-6">
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
            Email Address <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-3 sm:px-4 py-2 text-sm sm:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            placeholder="your@email.com"
          />
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            All license keys will be sent to this email address
          </p>
        </div>

        <div className="mb-4 sm:mb-6">
          <h3 className="text-base sm:text-lg font-medium mb-2 sm:mb-3">Server IP Addresses</h3>
          <p className="text-xs sm:text-sm text-gray-600 mb-3 sm:mb-4">
            Each license requires a unique IP address for the server where cPanel will be installed.
          </p>
          
          {groupedByProduct.map((product) => (
            <div key={product.id} className="mb-4 sm:mb-6 last:mb-0">
              <h4 className="text-sm sm:text-base font-medium text-primary mb-2 sm:mb-3 break-words">
                {product.name} ({product.quantity} license{product.quantity > 1 ? 's' : ''})
              </h4>
              <div className="space-y-2 sm:space-y-3">
                {product.licenses.map((license) => (
                  <div key={license.id} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                    <label className="text-xs sm:text-sm text-gray-600 sm:w-24 sm:flex-shrink-0">
                      License #{license.index}:
                    </label>
                    <input
                      type="text"
                      value={license.ipAddress}
                      onChange={(e) => updateIpAddress(license.id, e.target.value)}
                      required
                      className="flex-1 px-3 sm:px-4 py-2 text-sm sm:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                      placeholder="e.g., 192.168.1.1"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded text-sm sm:text-base break-words">
            {error}
          </div>
        )}

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6">
          <div className="flex items-start space-x-2 sm:space-x-3">
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              width="20" 
              height="20" 
              viewBox="0 0 24 24" 
              className="flex-shrink-0 mt-0.5 text-blue-700 w-5 h-5 sm:w-6 sm:h-6"
            >
              <path 
                fill="currentColor" 
                d="M5 21V9h3V7q0-1.671 1.165-2.835Q10.329 3 12 3t2.836 1.165T16 7v2h3v12zm7-4.5q.633 0 1.066-.434q.434-.433.434-1.066t-.434-1.066T12 13.5t-1.066.434Q10.5 14.367 10.5 15t.434 1.066q.433.434 1.066.434M9 9h6V7q0-1.25-.875-2.125T12 4t-2.125.875T9 7z"
              />
            </svg>
            <div className="text-xs sm:text-sm text-blue-800 flex-1 min-w-0">
              <p className="font-semibold">Secure Payment & Monthly Subscription</p>
              <p className="mt-1 break-words">
                You will be redirected to Stripe's secure checkout page. Your subscription will automatically renew each month.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6">
          <div className="flex items-start space-x-2 sm:space-x-3">
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              width="20" 
              height="20" 
              viewBox="0 0 24 24" 
              className="flex-shrink-0 mt-0.5 text-amber-700 w-5 h-5 sm:w-6 sm:h-6"
            >
              <path 
                fill="currentColor" 
                d="M1 21L12 2l11 19zm11-3q.425 0 .713-.288T13 17t-.288-.712T12 16t-.712.288T11 17t.288.713T12 18m-1-3h2v-5h-2z"
              />
            </svg>
            <div className="text-xs sm:text-sm text-amber-800 flex-1 min-w-0">
              <p className="font-semibold">Important: IP Address Binding</p>
              <p className="mt-1 break-words">
                Each license is bound to its specified IP address and can only be used on that server.
                Make sure to enter the correct public IPv4 address for each server.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6">
          <div className="flex items-start space-x-2 sm:space-x-3">
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              width="20" 
              height="20" 
              viewBox="0 0 24 24" 
              className="flex-shrink-0 mt-0.5 text-gray-600 w-5 h-5 sm:w-6 sm:h-6"
            >
              <path 
                fill="currentColor" 
                d="M11 17h2v-6h-2zm1-8q.425 0 .713-.288T13 8t-.288-.712T12 7t-.712.288T11 8t.288.713T12 9m0 13q-2.075 0-3.9-.788t-3.175-2.137T2.788 15.9T2 12t.788-3.9t2.137-3.175T8.1 2.788T12 2t3.9.788t3.175 2.137T21.213 8.1T22 12t-.788 3.9t-2.137 3.175t-3.175 2.138T12 22"
              />
            </svg>
            <div className="text-xs sm:text-sm text-gray-700 flex-1 min-w-0">
              <p className="font-semibold">Upgrade or Downgrade</p>
              <p className="mt-1 break-words">
                You can purchase a different license type on the same IP to upgrade or downgrade your plan. 
                However, you cannot purchase the same license type twice on the same IP address - your existing license will auto-renew.
              </p>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-primary text-white py-2.5 sm:py-3 px-4 sm:px-6 rounded-lg font-semibold hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
        >
          {loading ? 'Processing...' : `Subscribe - $${getTotalPrice().toFixed(2)}/mo`}
        </button>
      </form>
    </div>
  )
}

export default Checkout
