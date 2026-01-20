import { useState, useEffect } from 'react'
import api from '../config/api'
import ProductCard from '../components/ProductCard'

const Pricing = () => {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await api.get('/api/products')
        if (response.data.success) {
          setProducts(response.data.products)
        }
      } catch (error) {
        console.error('Error fetching products:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchProducts()
  }, [])

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center">
        <p className="text-gray-600">Loading products...</p>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="text-center mb-8 sm:mb-12">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4">Choose Your Plan</h1>
        <p className="text-sm sm:text-base md:text-lg text-gray-600 px-2">
          Select the perfect cPanel license for your needs
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5 lg:gap-4 xl:gap-5 max-w-7xl mx-auto">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      <div className="mt-8 sm:mt-12 text-center px-2">
        <p className="text-sm sm:text-base text-gray-600 mb-3 sm:mb-4">
          All plans include instant delivery and 24/7 support
        </p>
        <p className="text-xs sm:text-sm text-gray-500">
          * Custom branding and additional accounts are not included in these plans
        </p>
      </div>
    </div>
  )
}

export default Pricing

