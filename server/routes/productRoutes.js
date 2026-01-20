import express from 'express';

const router = express.Router();

// Static product data
const products = [
  {
    id: 'admin',
    name: 'cPanel Admin Cloud',
    price: 24.99,
    originalPrice: 35.99,
    discountPercent: 30,
    accountLimit: 'Up to 5 Accounts',
    description: 'Created for small to mid-level agencies and businesses, application developers, and web designers only needing a few accounts.',
    availability: 'Available on Cloud/VPS Only',
    features: {
      included: [
        'Unlimited websites',
        'WP Toolkit',
        'Website Builder',
        'Website Monitoring',
        'Email accounts',
        'SSL certificates',
        'Self-guided Migration'
      ],
      excluded: [
        // 'Custom branding',
        // 'Additional account'
      ]
    }
  },
  {
    id: 'pro',
    name: 'cPanel Pro Cloud',
    price: 37.99,
    originalPrice: 53.99,
    discountPercent: 30,
    accountLimit: 'Up to 30 Accounts',
    description: 'Optimal for mid-level businesses and large, growing agencies. Centralized server management for your expanding web presence.',
    availability: 'Available on Cloud/VPS Only',
    features: {
      included: [
        'Unlimited websites',
        'WP Toolkit',
        'Website Builder',
        'Website Monitoring',
        'Email accounts',
        'SSL certificates',
        'Self-guided Migration'
      ],
      excluded: [
        // 'Custom branding',
        // 'Additional account'
      ]
    }
  },
  {
    id: 'plus',
    name: 'cPanel Plus Cloud',
    price: 49.99,
    originalPrice: 71.99,
    discountPercent: 30,
    accountLimit: 'Up to 50 Accounts',
    description: 'Perfect for large hosting providers and enterprises. Advanced features and scalability for managing extensive hosting operations.',
    availability: 'Available on Cloud/VPS Only',
    features: {
      included: [
        'Unlimited websites',
        'WP Toolkit',
        'Website Builder',
        'Website Monitoring',
        'Email accounts',
        'SSL certificates',
        'Self-guided Migration'
      ],
      excluded: [
        // 'Custom branding',
        // 'Additional account'
      ]
    }
  },
  {
    id: 'premier',
    name: 'cPanel Premier Cloud',
    price: 58.99,
    originalPrice: 85.99,
    discountPercent: 30,
    accountLimit: 'Up to 100 Accounts',
    description: 'Created for data centers, enterprise level businesses, and larger web hosts.',
    availability: 'Available on Cloud/VPS& Metal/Dedicated ',
    features: {
      included: [
        'Unlimited websites',
        'WP Toolkit',
        'Website Builder',
        'Website Monitoring',
        'Email accounts',
        'SSL certificates',
        'Self-guided Migration'
      ],
      excluded: [
        // 'Custom branding',
        // 'Additional account'
      ]
    }
  }
];

// GET /api/products
router.get('/', (req, res) => {
  try {
    res.json({
      success: true,
      products
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching products',
      error: error.message
    });
  }
});

// GET /api/products/:id
router.get('/:id', (req, res) => {
  try {
    const product = products.find(p => p.id === req.params.id);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    res.json({
      success: true,
      product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching product',
      error: error.message
    });
  }
});

export default router;

