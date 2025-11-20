import { useCart } from '../context/CartContext'

const ProductCard = ({ product }) => {
  const { addToCart } = useCart()

  const handleAddToCart = () => {
    addToCart(product)
  }

  return (
    <div className="bg-white rounded-lg border-2 border-orange-200 p-6 shadow-lg hover:shadow-xl transition-shadow">
      <div className="text-center mb-6">
        <h3 className="text-2xl font-bold text-primary mb-4">{product.name}</h3>
        <div className="text-4xl font-bold text-black mb-2">
          ${product.price.toFixed(2)}<span className="text-lg font-normal">/mo</span>
        </div>
        <p className="text-black font-medium mb-2">{product.accountLimit}</p>
        <p className="text-sm text-gray-600 mb-4">{product.description}</p>
        <p className="text-sm text-gray-700 mb-6">{product.availability}</p>
      </div>

      <div className="mb-6 space-y-3">
        {product.features.included.map((feature, index) => (
          <div key={index} className="flex items-center text-black">
            <svg className="w-5 h-5 text-green-500 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            <span className="text-sm">{feature}</span>
          </div>
        ))}
        {product.features.excluded.map((feature, index) => (
          <div key={index} className="flex items-center text-gray-400">
            <svg className="w-5 h-5 text-red-500 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
            <span className="text-sm line-through">{feature}</span>
          </div>
        ))}
      </div>

      <button
        onClick={handleAddToCart}
        className={`w-full py-3 px-6 rounded-lg font-semibold transition-colors ${
          product.id === 'admin'
            ? 'bg-primary text-white hover:bg-primary-dark'
            : 'bg-white text-primary border-2 border-primary hover:bg-primary hover:text-white'
        }`}
      >
        Add to Cart
      </button>
    </div>
  )
}

export default ProductCard

