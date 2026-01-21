import { Link } from 'react-router-dom'
import logo from '../assets/images/image1.jpg'

const Footer = () => {
  return (
    <footer className="bg-gray-800 text-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <Link to="/" className="inline-block mb-4">
              <img 
                src={logo} 
                alt="Cpanelforless" 
                className="h-10 w-auto object-contain rounded-lg"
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
                <Link to="/blog" className="hover:text-primary transition-colors">Blog</Link>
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
                <Link to="/pricing" className="hover:text-primary transition-colors">cPanel Admin Cloud</Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-primary transition-colors">cPanel Pro Cloud</Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-primary transition-colors">cPanel Plus Cloud</Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-primary transition-colors">cPanel Premier Cloud</Link>
              </li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold mb-4">Contact</h4>
            <p className="text-gray-400">
              Email: info@cpanelforless.com<br />
              Address: Cpanelforless.
                       650 – 33 City Centre Drive, Mississauga
                       Ontario, L5R 2N5
            </p>
          </div>
        </div>
        
        <div className="border-t border-gray-700 mt-8 pt-8 text-center text-gray-400">
          <p>&copy; {new Date().getFullYear()} Cpanelforless. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer

