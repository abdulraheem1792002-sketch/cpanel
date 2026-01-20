/**
 * Get the display name for a product ID
 * @param {string} productId - The product ID (admin, pro, plus, premier)
 * @returns {string} - The product display name
 */
export const getProductName = (productId) => {
  const productNames = {
    'admin': 'cPanel Admin Cloud',
    'pro': 'cPanel Pro Cloud',
    'plus': 'cPanel Plus Cloud',
    'premier': 'cPanel Premier Cloud'
  };
  
  return productNames[productId?.toLowerCase()] || productId || 'Unknown Product';
};

/**
 * Validate if a product ID is valid
 * @param {string} productId - The product ID to validate
 * @returns {boolean} - True if valid
 */
export const isValidProduct = (productId) => {
  return ['admin', 'pro', 'plus', 'premier'].includes(productId?.toLowerCase());
};

