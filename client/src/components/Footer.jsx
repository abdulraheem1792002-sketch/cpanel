import { Link } from 'react-router-dom'
import logo from '../assets/logos/License pal.png'

const Footer = () => {
  return (
    <footer className="bg-gray-800 text-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <Link to="/" className="inline-block mb-4">
              <img 
                src={logo} 
                alt="License Pal" 
                className="rounded-[20px]
                  h-8 sm:h-10 max-w-[140px] sm:max-w-[180px] object-contain"
                
              />
            </Link>
            <p className="text-gray-400">
              Your trusted source for cPanel licenses. Get the best deals on Admin and Pro licenses.
            </p>
          </div>
          
          <div>
            <h4 className="font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2 text-gray-400">
              <li>
                <Link to="/" className="hover:text-primary transition-colors">Home</Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-primary transition-colors">About</Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-primary transition-colors">Pricing</Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-primary transition-colors">Contact</Link>
              </li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold mb-4">Products</h4>
            <ul className="space-y-2 text-gray-400">
              <li>
                <Link to="/pricing" className="hover:text-primary transition-colors">Admin License</Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-primary transition-colors">Pro License</Link>
              </li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold mb-4">Contact</h4>
            <p className="text-gray-400">
              Email: support@licensepal.com<br />
              Phone: +1 (555) 123-4567
            </p>
          </div>
        </div>
        
        <div className="border-t border-gray-700 mt-8 pt-8 text-center text-gray-400">
          <p>&copy; {new Date().getFullYear()} License Pal. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer

