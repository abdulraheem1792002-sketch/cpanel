import { useCart } from '../context/CartContext'

const ProductCard = ({ product }) => {
  const { addToCart } = useCart()

  const handleAddToCart = () => {
    addToCart(product)
  }

  return (
    <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl border border-gray-200 p-3 sm:p-4 lg:p-3 xl:p-4 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden h-full flex flex-col group">
      {/* Header Section */}
      <div className="text-center mb-2 sm:mb-3">
        <div className="mb-2 sm:mb-3">
          <h3 className="text-base sm:text-lg lg:text-base xl:text-lg font-extrabold text-gray-900 mb-1">{product.name}</h3>
          {product.originalPrice && product.discountPercent && (
            <p className="text-xs sm:text-sm font-bold text-red-600 mb-2">
              {product.discountPercent}% OFF - Limited Time!
            </p>
          )}
        </div>
        
        {/* Pricing Section */}
        <div className="mb-2 sm:mb-3 bg-white rounded-xl p-2.5 sm:p-3 lg:p-2.5 xl:p-3 shadow-inner border border-gray-100">
          {product.originalPrice ? (
            <div className="space-y-0.5 sm:space-y-1">
              <div className="flex items-center justify-center gap-2 sm:gap-3">
                <span className="text-sm sm:text-base lg:text-sm xl:text-base text-gray-400 line-through font-medium">
                  ${product.originalPrice.toFixed(2)}
                </span>
                <span className="text-2xl sm:text-3xl lg:text-2xl xl:text-3xl font-black text-gray-900">
                  ${product.price.toFixed(2)}
                </span>
              </div>
              <div className="text-xs sm:text-sm lg:text-xs xl:text-sm text-gray-500 font-medium">per month</div>
            </div>
          ) : (
            <div className="space-y-0.5 sm:space-y-1">
              <div className="text-2xl sm:text-3xl lg:text-2xl xl:text-3xl font-black text-gray-900">
                ${product.price.toFixed(2)}
              </div>
              <div className="text-xs sm:text-sm lg:text-xs xl:text-sm text-gray-500 font-medium">per month</div>
            </div>
          )}
        </div>
        
        <div className="mb-2 sm:mb-3">
          <p className="text-sm sm:text-base lg:text-sm xl:text-base font-bold text-gray-800 mb-1">{product.accountLimit}</p>
          <p className="text-xs sm:text-sm lg:text-xs xl:text-sm text-gray-600 leading-relaxed mb-1">{product.description}</p>
          <p className="text-[10px] sm:text-xs lg:text-[10px] xl:text-xs text-gray-500 font-medium">{product.availability}</p>
        </div>
      </div>

      {/* Features Section */}
      <div className="mb-2 sm:mb-3 space-y-1.5 sm:space-y-2 bg-gray-50 rounded-xl p-2.5 sm:p-3 lg:p-2.5 xl:p-3 flex-grow">
        <h4 className="text-xs sm:text-sm lg:text-xs xl:text-sm font-bold text-gray-700 mb-2 sm:mb-2.5 uppercase tracking-wide">What's Included</h4>
        {product.features.included.map((feature, index) => (
          <div key={index} className="flex items-center text-gray-700">
            <div className="flex-shrink-0 w-4 h-4 sm:w-5 sm:h-5 lg:w-4 lg:h-4 xl:w-5 xl:h-5 bg-green-100 rounded-full flex items-center justify-center mr-2 sm:mr-3">
              <svg className="w-2.5 h-2.5 sm:w-3 sm:h-3 lg:w-2.5 lg:h-2.5 xl:w-3 xl:h-3 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </div>
            <span className="text-xs sm:text-sm lg:text-xs xl:text-sm font-medium">{feature}</span>
          </div>
        ))}
        {product.features.excluded.map((feature, index) => (
          <div key={index} className="flex items-center text-gray-400">
            <div className="flex-shrink-0 w-4 h-4 sm:w-5 sm:h-5 lg:w-4 lg:h-4 xl:w-5 xl:h-5 bg-gray-200 rounded-full flex items-center justify-center mr-2 sm:mr-3">
              <svg className="w-2.5 h-2.5 sm:w-3 sm:h-3 lg:w-2.5 lg:h-2.5 xl:w-3 xl:h-3 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </div>
            <span className="text-xs sm:text-sm lg:text-xs xl:text-sm line-through">{feature}</span>
          </div>
        ))}
      </div>

      {/* CTA Button */}
      <button
        onClick={handleAddToCart}
        className="w-full py-2.5 sm:py-3 px-4 sm:px-6 rounded-xl font-bold text-sm sm:text-base transition-all duration-300 transform hover:scale-105 hover:shadow-lg mt-auto text-white shadow-md"
        style={{ backgroundColor: '#ea580c' }}
        onMouseEnter={(e) => e.target.style.backgroundColor = '#c2410c'}
        onMouseLeave={(e) => e.target.style.backgroundColor = '#ea580c'}
      >
        Add to Cart
      </button>
    </div>
  )
}

export default ProductCard

