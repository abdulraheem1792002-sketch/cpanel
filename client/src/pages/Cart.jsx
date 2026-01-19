import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'

const Cart = () => {
  const { cart, removeFromCart, updateQuantity, getTotalPrice, clearCart } = useCart()
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const handleProceedToCheckout = () => {
    if (!isAuthenticated) {
      // Redirect to login with return URL to checkout
      navigate('/login?redirect=/checkout')
    } else {
      navigate('/checkout')
    }
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 text-center">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4">Your Cart is Empty</h1>
        <p className="text-sm sm:text-base text-gray-600 mb-6 sm:mb-8">Add some products to get started!</p>
        <Link
          to="/pricing"
          className="inline-block bg-primary text-white px-6 sm:px-8 py-2 sm:py-3 rounded-lg font-semibold hover:bg-primary-dark transition-colors text-sm sm:text-base"
        >
          View Products
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 md:py-12">
      <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-4 sm:mb-6 md:mb-8">Shopping Cart</h1>

      <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-4 sm:mb-6">
        {cart.map((item) => (
          <div key={item.id} className="py-4 sm:py-6 border-b last:border-b-0">
            {/* Mobile Layout */}
            <div className="block sm:hidden">
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1 pr-2">
                  <h3 className="text-lg font-semibold text-primary mb-1">{item.name}</h3>
                  <p className="text-sm text-gray-600 mb-1">{item.accountLimit}</p>
                  <p className="text-xs text-gray-500">${item.price.toFixed(2)}/mo</p>
                </div>
                <button
                  onClick={() => removeFromCart(item.id)}
                  className="text-red-500 hover:text-red-700 flex-shrink-0"
                  title="Remove item"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="w-8 h-8 rounded-full border border-gray-300 hover:bg-gray-100 flex items-center justify-center text-sm font-semibold"
                  >
                    -
                  </button>
                  <span className="w-10 text-center font-semibold text-sm">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="w-8 h-8 rounded-full border border-gray-300 hover:bg-gray-100 flex items-center justify-center text-sm font-semibold"
                  >
                    +
                  </button>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500 mb-0.5">Item Total</p>
                  <p className="font-bold text-primary text-lg">${(item.price * item.quantity).toFixed(2)}</p>
                </div>
              </div>
            </div>

            {/* Desktop Layout */}
            <div className="hidden sm:flex items-center justify-between">
              <div className="flex-1 pr-4">
                <h3 className="text-lg sm:text-xl font-semibold text-primary mb-1">{item.name}</h3>
                <p className="text-sm sm:text-base text-gray-600 mb-1">{item.accountLimit}</p>
                <p className="text-xs sm:text-sm text-gray-500">${item.price.toFixed(2)}/mo</p>
              </div>

              <div className="flex items-center space-x-3 sm:space-x-4">
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border border-gray-300 hover:bg-gray-100 flex items-center justify-center transition-colors"
                  >
                    <span className="text-base sm:text-lg font-semibold">-</span>
                  </button>
                  <span className="w-10 sm:w-12 text-center font-semibold text-sm sm:text-base">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border border-gray-300 hover:bg-gray-100 flex items-center justify-center transition-colors"
                  >
                    <span className="text-base sm:text-lg font-semibold">+</span>
                  </button>
                </div>

                <div className="text-right w-20 sm:w-24">
                  <p className="font-semibold text-sm sm:text-base">${(item.price * item.quantity).toFixed(2)}</p>
                </div>

                <button
                  onClick={() => removeFromCart(item.id)}
                  className="text-red-500 hover:text-red-700 ml-2 sm:ml-4 transition-colors"
                  title="Remove item"
                >
                  <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-4 sm:mb-6">
        <div className="flex justify-between items-center mb-3 sm:mb-4">
          <span className="text-lg sm:text-xl font-semibold">Total:</span>
          <span className="text-xl sm:text-2xl md:text-3xl font-bold text-primary">${getTotalPrice().toFixed(2)}</span>
        </div>
        <p className="text-xs sm:text-sm text-gray-500">Billed monthly</p>
      </div>

      {/* Login prompt for guests */}
      {!isAuthenticated && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6">
          <div className="flex items-start sm:items-center space-x-2 sm:space-x-3">
            <svg className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5 sm:mt-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-xs sm:text-sm text-amber-800">
              You need to <Link to="/login?redirect=/checkout" className="font-semibold underline hover:text-amber-900">sign in</Link> or <Link to="/signup?redirect=/checkout" className="font-semibold underline hover:text-amber-900">create an account</Link> to proceed to checkout.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
        <Link
          to="/pricing"
          className="flex-1 text-center py-2.5 sm:py-3 px-4 sm:px-6 border-2 border-primary text-primary rounded-lg font-semibold hover:bg-primary hover:text-white transition-colors text-sm sm:text-base"
        >
          Continue Shopping
        </Link>
        <button
          onClick={handleProceedToCheckout}
          className="flex-1 text-center py-2.5 sm:py-3 px-4 sm:px-6 bg-primary text-white rounded-lg font-semibold hover:bg-primary-dark transition-colors text-sm sm:text-base"
        >
          {isAuthenticated ? 'Proceed to Checkout' : 'Sign in to Checkout'}
        </button>
      </div>
    </div>
  )
}

export default Cart

