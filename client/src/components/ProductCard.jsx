import { useCart } from '../context/CartContext'

const ProductCard = ({ product }) => {
  const { addToCart } = useCart()

  const handleAddToCart = () => {
    addToCart(product)
  }

  return (
    <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl border border-gray-200 p-3 sm:p-4 lg:p-3 xl:p-4 shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden h-full flex flex-col group">
      {/* Discount Ribbon - Top Right Corner */}
      {product.originalPrice && product.discountPercent && (
        <div className="absolute -top-1 -right-1 sm:-top-2 sm:-right-2 z-20">
          <div className="relative">
            <div className="bg-gradient-to-br from-red-500 to-red-600 text-white px-3 py-1 sm:px-4 sm:py-1.5 lg:px-3 lg:py-1 xl:px-4 xl:py-1.5 transform rotate-12 shadow-lg">
              <div className="flex flex-col items-center">
                <span className="text-[9px] sm:text-[10px] lg:text-[9px] xl:text-[10px] font-extrabold">{product.discountPercent}%</span>
                <span className="text-[7px] sm:text-[8px] lg:text-[7px] xl:text-[8px] font-bold">OFF</span>
              </div>
            </div>
            <div className="absolute -bottom-0.5 left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-3 border-r-3 border-t-3 border-transparent border-t-red-700"></div>
          </div>
        </div>
      )}

      {/* Header Section */}
      <div className="text-center mb-2 sm:mb-3 lg:mb-2 xl:mb-3">
        <div className="mb-2">
          <h3 className="text-lg sm:text-xl lg:text-lg xl:text-xl font-extrabold text-gray-900 mb-1">{product.name}</h3>
          {product.originalPrice && product.discountPercent && (
            <div className="inline-block bg-red-50 border border-red-200 rounded-full px-1.5 py-0.5 sm:px-2 lg:px-1.5 xl:px-2">
              <p className="text-red-600 text-[9px] sm:text-[10px] lg:text-[9px] xl:text-[10px] font-bold">Limited Time Offer!</p>
            </div>
          )}
        </div>
        
        {/* Pricing Section */}
        <div className="mb-2 sm:mb-3 lg:mb-2 xl:mb-3 bg-white rounded-xl p-2 sm:p-3 lg:p-2 xl:p-3 shadow-inner border border-gray-100">
          {product.originalPrice ? (
            <div className="space-y-0.5 sm:space-y-1">
              <div className="flex items-center justify-center gap-1.5 sm:gap-2 lg:gap-1.5 xl:gap-2">
                <span className="text-xs sm:text-sm lg:text-xs xl:text-sm text-gray-400 line-through font-medium">
                  ${product.originalPrice.toFixed(2)}
                </span>
                <span className="text-2xl sm:text-3xl lg:text-2xl xl:text-3xl font-black text-gray-900">
                  ${product.price.toFixed(2)}
                </span>
              </div>
              <div className="text-[10px] sm:text-xs lg:text-[10px] xl:text-xs text-gray-500 font-medium">per month</div>
            </div>
          ) : (
            <div className="space-y-0.5 sm:space-y-1">
              <div className="text-2xl sm:text-3xl lg:text-2xl xl:text-3xl font-black text-gray-900">
                ${product.price.toFixed(2)}
              </div>
              <div className="text-[10px] sm:text-xs lg:text-[10px] xl:text-xs text-gray-500 font-medium">per month</div>
            </div>
          )}
        </div>
        
        <div className="mb-2 sm:mb-3 lg:mb-2 xl:mb-3">
          <p className="text-xs sm:text-sm lg:text-xs xl:text-sm font-bold text-gray-800 mb-0.5 sm:mb-1">{product.accountLimit}</p>
          <p className="text-[11px] sm:text-xs lg:text-[11px] xl:text-xs text-gray-600 leading-snug mb-0.5 sm:mb-1">{product.description}</p>
          <p className="text-[9px] sm:text-[10px] lg:text-[9px] xl:text-[10px] text-gray-500 font-medium">{product.availability}</p>
        </div>
      </div>

      {/* Features Section */}
      <div className="mb-2 sm:mb-3 lg:mb-2 xl:mb-3 space-y-1 sm:space-y-1.5 lg:space-y-1 xl:space-y-1.5 bg-gray-50 rounded-xl p-2 sm:p-3 lg:p-2 xl:p-3 flex-grow">
        <h4 className="text-[10px] sm:text-xs lg:text-[10px] xl:text-xs font-bold text-gray-700 mb-1.5 sm:mb-2 lg:mb-1.5 xl:mb-2 uppercase tracking-wide">What's Included</h4>
        {product.features.included.map((feature, index) => (
          <div key={index} className="flex items-center text-gray-700">
            <div className="flex-shrink-0 w-3.5 h-3.5 sm:w-4 sm:h-4 lg:w-3.5 lg:h-3.5 xl:w-4 xl:h-4 bg-green-100 rounded-full flex items-center justify-center mr-1.5 sm:mr-2 lg:mr-1.5 xl:mr-2">
              <svg className="w-2 h-2 sm:w-2.5 sm:h-2.5 lg:w-2 lg:h-2 xl:w-2.5 xl:h-2.5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </div>
            <span className="text-[10px] sm:text-xs lg:text-[10px] xl:text-xs font-medium leading-tight">{feature}</span>
          </div>
        ))}
        {product.features.excluded.map((feature, index) => (
          <div key={index} className="flex items-center text-gray-400">
            <div className="flex-shrink-0 w-3.5 h-3.5 sm:w-4 sm:h-4 lg:w-3.5 lg:h-3.5 xl:w-4 xl:h-4 bg-gray-200 rounded-full flex items-center justify-center mr-1.5 sm:mr-2 lg:mr-1.5 xl:mr-2">
              <svg className="w-2 h-2 sm:w-2.5 sm:h-2.5 lg:w-2 lg:h-2 xl:w-2.5 xl:h-2.5 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </div>
            <span className="text-[10px] sm:text-xs lg:text-[10px] xl:text-xs line-through leading-tight">{feature}</span>
          </div>
        ))}
      </div>

      {/* CTA Button */}
      <button
        onClick={handleAddToCart}
        className="w-full py-2 sm:py-2.5 lg:py-2 xl:py-2.5 px-3 sm:px-4 lg:px-3 xl:px-4 rounded-xl font-bold text-xs sm:text-sm lg:text-xs xl:text-sm transition-all duration-300 transform hover:scale-105 hover:shadow-lg mt-auto text-white shadow-md"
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

