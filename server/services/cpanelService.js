import axios from 'axios';
import License from '../models/License.js';

/**
 * Generate a cPanel license using the Partner API
 * Falls back to mock generation if API key is not available
 */
export const generateLicense = async (product, orderId) => {
  const apiKey = process.env.CPANEL_API_KEY;

  // If no API key, generate a mock license
  if (!apiKey || apiKey === 'your_cpanel_api_key') {
    console.log('⚠️  Using mock license generation (CPANEL_API_KEY not configured)');
    return generateMockLicense(product, orderId);
  }

  try {
    // Call cPanel Partner API
    const response = await axios.post(
      'https://api.cpanel.net/partner/licenses',
      {
        package: product, // 'admin' or 'pro'
        ip: 'auto',
        term: 'monthly'
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const licenseKey = response.data.license_key || response.data.key || response.data.license;

    if (!licenseKey) {
      throw new Error('No license key returned from cPanel API');
    }

    // Save license to database
    const license = await License.create({
      licenseKey,
      product,
      orderId,
      status: 'active',
      ipAddress: 'auto'
    });

    return {
      success: true,
      licenseKey,
      license
    };
  } catch (error) {
    console.error('cPanel API Error:', error.response?.data || error.message);
    
    // Fallback to mock if API fails
    console.log('⚠️  Falling back to mock license generation');
    return generateMockLicense(product, orderId);
  }
};

/**
 * Generate a mock license for testing/development
 */
const generateMockLicense = async (product, orderId) => {
  // Generate a mock license key format: CPANEL-{PRODUCT}-{RANDOM}
  const randomString = Math.random().toString(36).substring(2, 15).toUpperCase();
  const licenseKey = `CPANEL-${product.toUpperCase()}-${randomString}-${Date.now().toString().slice(-6)}`;

  // Save mock license to database
  const license = await License.create({
    licenseKey,
    product,
    orderId,
    status: 'active',
    ipAddress: 'auto'
  });

  return {
    success: true,
    licenseKey,
    license,
    isMock: true
  };
};

