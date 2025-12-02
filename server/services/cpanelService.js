import axios from 'axios';
import License from '../models/License.js';

/**
 * Generate a cPanel license using the Partner API
 * Falls back to mock generation if API key is not available
 * @param {string} product - The product type ('admin' or 'pro')
 * @param {string} orderId - The order ID
 * @param {string} ipAddress - The server IP address (REQUIRED - cPanel API mandates this)
 */
export const generateLicense = async (product, orderId, ipAddress) => {
  const apiKey = process.env.CPANEL_API_KEY;

  // IP address is MANDATORY for cPanel API - validate it first
  if (!ipAddress || !ipAddress.trim()) {
    throw new Error('IP address is REQUIRED for cPanel license generation. The cPanel API requires the server IP address where the license will be used.');
  }

  // Validate IP address format (IPv4) - cPanel API requires valid IPv4 format
  const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  if (!ipRegex.test(ipAddress.trim())) {
    throw new Error('Invalid IP address format. The cPanel API requires a valid IPv4 address (e.g., 192.168.1.1).');
  }

  const trimmedIP = ipAddress.trim();

  // If no API key, generate a mock license
  if (!apiKey || apiKey === 'your_cpanel_api_key') {
    console.log('⚠️  Using mock license generation (CPANEL_API_KEY not configured)');
    return generateMockLicense(product, orderId, trimmedIP);
  }

  try {
    // Call cPanel Partner API
    // NOTE: The 'ip' parameter is MANDATORY - cPanel API requires the server IP address
    const response = await axios.post(
      'https://api.cpanel.net/partner/licenses',
      {
        package: product, // 'admin' or 'pro'
        ip: trimmedIP, // REQUIRED: Server IP address where cPanel license will be used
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

    // Save license to database with the IP address it's bound to
    const license = await License.create({
      licenseKey,
      product,
      orderId,
      status: 'active',
      ipAddress: trimmedIP // Store the IP address the license is bound to
    });

    return {
      success: true,
      licenseKey,
      license
    };
  } catch (error) {
    console.error('cPanel API Error:', error.response?.data || error.message);
    
    // Check if error is related to IP address requirement
    if (error.response?.data) {
      const errorData = error.response.data;
      if (errorData.message && (errorData.message.includes('ip') || errorData.message.includes('IP'))) {
        throw new Error(`cPanel API Error: ${errorData.message}. IP address is required for license generation.`);
      }
    }
    
    // Fallback to mock if API fails (only for non-IP-related errors)
    console.log('⚠️  Falling back to mock license generation');
    return generateMockLicense(product, orderId, trimmedIP);
  }
};

/**
 * Generate a mock license for testing/development
 * @param {string} product - The product type ('admin' or 'pro')
 * @param {string} orderId - The order ID
 * @param {string} ipAddress - The server IP address (required, even for mock)
 */
const generateMockLicense = async (product, orderId, ipAddress) => {
  // IP address should always be provided (validated in parent function)
  if (!ipAddress || !ipAddress.trim()) {
    throw new Error('IP address is required even for mock license generation');
  }

  // Generate a mock license key format: CPANEL-{PRODUCT}-{RANDOM}
  const randomString = Math.random().toString(36).substring(2, 15).toUpperCase();
  const licenseKey = `CPANEL-${product.toUpperCase()}-${randomString}-${Date.now().toString().slice(-6)}`;

  // Save mock license to database with IP address
  const license = await License.create({
    licenseKey,
    product,
    orderId,
    status: 'active',
    ipAddress: ipAddress.trim() // Always use the provided IP address
  });

  return {
    success: true,
    licenseKey,
    license,
    isMock: true
  };
};

