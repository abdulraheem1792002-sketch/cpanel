import axios from 'axios';
import { XMLParser } from 'fast-xml-parser';
import License from '../models/License.js';
import mongoose from 'mongoose';
/**
 * Register/Authenticate with cPanel Partner API to get an API key
 * Uses XMLregisterAuth.cgi endpoint with Basic Auth (username/password)
 * Based on official cPanel Postman collection
 * @param {string} userEmail - Partner account email (username for Basic Auth)
 * @param {string} password - Partner account password (for Basic Auth)
 * @param {string} pickupPhrase - Pickup phrase/passphrase
 * @param {string} service - Service name (should be 'M2API' per official docs)
 * @returns {Promise<string>} API key from the registration response
 */
const getApiKeyFromRegistration = async (userEmail, password, pickupPhrase, service = 'M2API') => {
  try {
    const params = new URLSearchParams({
      user: userEmail,
      pickup: pickupPhrase,
      service: service
    });

    // Create Basic Auth header (username:password base64 encoded)
    const basicAuth = Buffer.from(`${userEmail}:${password}`).toString('base64');

    console.log('🔐 Registering with cPanel Partner API to get API key...');
    console.log(`   User: ${userEmail}`);
    console.log(`   Service: ${service}`);
    console.log(`   Using Basic Auth (as per official cPanel API)`);

    const response = await axios.get(
      `https://manage2.cpanel.net/XMLregisterAuth.cgi?${params.toString()}`,
      {
        headers: {
          'Accept': 'application/json, application/xml, text/xml',
          'Authorization': `Basic ${basicAuth}` // REQUIRED: Basic Auth with username:password
        }
      }
    );

    // Parse response - API may return XML even with output=JSON
    let responseData = response.data;
    
    // If response is XML string, parse it
    if (typeof responseData === 'string' && responseData.trim().startsWith('<')) {
      const parser = new XMLParser();
      responseData = parser.parse(responseData);
    }

    // Check for XML format response (XMLregisterAuth element)
    if (responseData.XMLregisterAuth) {
      const xmlResponse = responseData.XMLregisterAuth;
      
      // Check status - "1" means success, "0" means failure
      if (xmlResponse.status === '0' || xmlResponse.status === 0) {
        const reason = xmlResponse.reason || 'Registration failed';
        throw new Error(`cPanel Registration Error: ${reason}`);
      }
      
      // Extract API key from XML response
      const apiKey = xmlResponse.key;
      if (!apiKey) {
        throw new Error(`cPanel Registration Error: No API key returned. Reason: ${xmlResponse.reason || 'Unknown'}`);
      }
      
      console.log('✅ Successfully registered and obtained API key');
      return apiKey;
    }

    // Try JSON format response
    const apiKey = responseData.key || responseData.api_key;
    if (!apiKey) {
      throw new Error('No API key returned from cPanel registration');
    }

    console.log('✅ Successfully registered and obtained API key');
    return apiKey;
  } catch (error) {
    const errorResponse = error.response?.data;
    console.error('❌ cPanel Registration Error:', errorResponse || error.message);
    
    // Parse XML error response if present
    if (typeof errorResponse === 'string' && errorResponse.trim().startsWith('<')) {
      try {
        const parser = new XMLParser();
        const parsedError = parser.parse(errorResponse);
        if (parsedError.XMLregisterAuth) {
          const reason = parsedError.XMLregisterAuth.reason || 'Registration failed';
          throw new Error(`cPanel Registration Error: ${reason}`);
        }
      } catch (parseError) {
        // If parsing fails, use original error
      }
    }
    
    throw error;
  }
};

/**
 * Generate a cPanel license using the Partner API
 * Falls back to mock generation if API key is not available
 * @param {string} product - The product type ('admin' or 'pro')
 * @param {string} orderId - The order ID
 * @param {string} ipAddress - The server IP address (REQUIRED - cPanel API mandates this)
 */
export const generateLicense = async (product, orderId, ipAddress) => {
  let apiKey = process.env.CPANEL_API_KEY;
  const cpanelUser = process.env.CPANEL_USER; // Partner account email (username for Basic Auth)
  const cpanelPassword = process.env.CPANEL_PASSWORD; // Partner account password (for Basic Auth)
  const cpanelPickup = process.env.CPANEL_PICKUP; // Pickup phrase/passphrase
  const cpanelService = process.env.CPANEL_SERVICE || 'M2API'; // Service name (M2API per official docs)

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

  // If no API key but we have user email, password, and pickup phrase, try to get API key from registration
  if ((!apiKey || apiKey === 'your_cpanel_api_key') && cpanelUser && cpanelPassword && cpanelPickup) {
    console.log('🔑 No API key found, attempting to get one via registration...');
    try {
      apiKey = await getApiKeyFromRegistration(cpanelUser, cpanelPassword, cpanelPickup, cpanelService);
      console.log('✅ API key obtained successfully via registration');
    } catch (regError) {
      console.error('❌ Failed to get API key via registration:', regError.message);
      console.log('⚠️  Falling back to mock license generation');
      return generateMockLicense(product, orderId, trimmedIP);
    }
  }

  // If still no API key, generate a mock license
  if (!apiKey || apiKey === 'your_cpanel_api_key') {
    console.log('⚠️  Using mock license generation (CPANEL_API_KEY not configured and registration failed)');
    return generateMockLicense(product, orderId, trimmedIP);
  }

  try {
    // Call cPanel Partner API - Official XMLlicenseAdd.cgi endpoint
    // Based on cPanel Partner API documentation:
    // Required parameters: apikey, packageid (numeric ID), ip, term
    // The API expects packageid (numeric) not package (text)
    
    // Map product names to package IDs
    // IMPORTANT: These IDs are account-specific! Get them from XMLlicenseInfo.cgi
    // Based on your account:
    // - "admin" = packageid 21159
    // - "pro" = packageid 21163 (cPanel Pro Cloud)
    // - "plus" = packageid (configure via CPANEL_PACKAGE_ID_PLUS)
    // - "premier" = packageid (configure via CPANEL_PACKAGE_ID_PREMIER)
    // You can override these via environment variables if needed
    const packageIdMap = {
      'admin': process.env.CPANEL_PACKAGE_ID_ADMIN || '21159', // Admin package ID
      'pro': process.env.CPANEL_PACKAGE_ID_PRO || '21163', // cPanel Pro Cloud
      'plus': process.env.CPANEL_PACKAGE_ID_PLUS || '22081', // cPanel Plus Cloud
      'premier': process.env.CPANEL_PACKAGE_ID_PREMIER || '21167' // cPanel Premier Cloud
    };
    
    const packageId = packageIdMap[product.toLowerCase()];
    if (!packageId) {
      throw new Error(`Invalid product type: ${product}. Must be 'admin', 'pro', 'plus', or 'premier'. Package ID not configured for ${product}.`);
    }
    
    // Build query parameters according to official cPanel API specification
    // IMPORTANT: The API expects 'packageid' (numeric), not 'package' (text)
    const params = new URLSearchParams({
      apikey: apiKey, // API key obtained from XMLregisterAuth.cgi
      packageid: packageId, // REQUIRED: Numeric package ID (not text like 'admin' or 'pro')
      ip: trimmedIP, // REQUIRED: Server IP address
      term: 'monthly' // License term
    });

    // Add user email if available (may be required for some Partner accounts)
    if (cpanelUser) {
      params.append('user', cpanelUser);
    }

    console.log('🔑 Calling cPanel XMLlicenseAdd.cgi API...');
    console.log(`   Endpoint: https://manage2.cpanel.net/XMLlicenseAdd.cgi`);
    console.log(`   Parameters: apikey=[HIDDEN], packageid=${packageId} (product: ${product}), ip=${trimmedIP}, term=monthly`);
    console.log(`   User: ${cpanelUser || 'Not provided'}`);
    console.log(`   Note: Using 'packageid' parameter (numeric ID) instead of 'package' (text)`);

    // Make GET request to XMLlicenseAdd.cgi
    // Official cPanel API format: GET with query parameters, no special auth headers needed
    // The 'apikey' parameter from XMLregisterAuth is used for authentication
    const response = await axios.get(
      `https://manage2.cpanel.net/XMLlicenseAdd.cgi?${params.toString()}`,
      {
        headers: {
          'Accept': 'application/json, application/xml, text/xml'
        }
      }
    );

    // Parse response - API may return XML even with output=JSON
    let responseData = response.data;
    
    // Log raw response for debugging
    console.log('📥 Raw API response:', typeof responseData === 'string' ? responseData.substring(0, 200) : JSON.stringify(responseData).substring(0, 200));
    
    // If response is XML string, parse it
    if (typeof responseData === 'string' && responseData.trim().startsWith('<')) {
      const parser = new XMLParser({
        ignoreAttributes: false,
        attributeNamePrefix: '',
        parseAttributeValue: true
      });
      responseData = parser.parse(responseData);
      console.log('📄 Parsed XML response structure:', JSON.stringify(responseData, null, 2));
    }

    // Check for XML format response (XMLlicenseAdd element)
    if (responseData.XMLlicenseAdd) {
      const xmlResponse = responseData.XMLlicenseAdd;
      
      // Check status - "1" means success, "0" means failure
      if (xmlResponse.status === '0' || xmlResponse.status === 0) {
        const reason = xmlResponse.reason || 'Unknown error';
        throw new Error(`cPanel API Error: ${reason}`);
      }
      
      // Extract license key from XML response
      // The API returns 'licenseid' (e.g., "96070601"), format it as "L" + licenseid (e.g., "L96070601")
      // This matches the license naming convention in XMLlicenseInfo
      const licenseId = xmlResponse.licenseid || xmlResponse.license_id;
      if (!licenseId) {
        // Fallback to other possible field names
        const licenseKey = xmlResponse.key || xmlResponse.license_key || xmlResponse.license;
        if (!licenseKey) {
          console.error('Full XML response:', xmlResponse);
          throw new Error(`cPanel API Error: No license ID or key returned. Response: ${JSON.stringify(xmlResponse)}`);
        }
        // If we got a key but not licenseid, use the key as-is
        const license = await License.create({
          licenseKey,
          product,
          orderId,
          status: 'active',
          ipAddress: trimmedIP
        });

        return {
          success: true,
          licenseKey,
          license
        };
      }
      
      // Format license key as "L" + licenseid (e.g., "L96070601")
      const licenseKey = `L${licenseId}`;
      
      console.log(`✅ License created successfully: ${licenseKey} (ID: ${licenseId})`);
      
      // Save license to database with the IP address it's bound to
      const license = await License.create({
        licenseKey,
        product,
        orderId,
        status: 'active',
        ipAddress: trimmedIP
      });

      return {
        success: true,
        licenseKey,
        license,
        licenseId: licenseId // Also return the numeric license ID
      };
    }

    // Try JSON format response (fallback)
    const licenseKey = responseData.license_key || responseData.key || responseData.license || (responseData.licenseid ? `L${responseData.licenseid}` : null);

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
    // Log full error details for debugging
    const errorResponse = error.response?.data;
    const errorMessage = error.message || 'Unknown error';
    const statusCode = error.response?.status;
    
    console.error('❌ cPanel API Error:', errorResponse || errorMessage);
    console.error('Full error details:', {
      status: statusCode,
      statusText: error.response?.statusText,
      data: errorResponse,
      message: errorMessage
    });
    
    // Parse XML error response if present
    let parsedReason = '';
    if (typeof errorResponse === 'string' && errorResponse.trim().startsWith('<')) {
      try {
        const parser = new XMLParser();
        const parsedError = parser.parse(errorResponse);
        if (parsedError.XMLlicenseAdd) {
          const xmlError = parsedError.XMLlicenseAdd;
          parsedReason = xmlError.reason || xmlError.message || '';
          
          // Log detailed error for debugging
          console.error('cPanel API XML Error Response:', {
            status: xmlError.status,
            reason: parsedReason,
            fullResponse: xmlError
          });
        }
      } catch (parseError) {
        // If parsing fails, use original error
        console.error('Error parsing XML response:', parseError);
      }
    }
    
    // Handle 401 Unauthorized errors with helpful messages
    if (statusCode === 401) {
      const authErrorMsg = parsedReason || 'Authentication failed';
      console.error('\n🔐 AUTHENTICATION ERROR DETECTED');
      console.error('Possible causes:');
      console.error('  1. Invalid or expired API key');
      console.error('  2. API key format is incorrect');
      console.error('  3. API key does not have permission for license generation');
      console.error('  4. Missing user email (may be required for Partner API)');
      console.error('\n💡 Solutions to try:');
      console.error('  - Verify CPANEL_API_KEY in your .env file');
      console.error('  - Check if your API key is a Partner API key (not WHM access hash)');
      console.error('  - Try adding CPANEL_USER (your Partner account email) to .env');
      console.error('  - Verify the API key has license generation permissions');
      console.error(`\nError reason: ${authErrorMsg || 'Unauthorized (401)'}\n`);
      
      throw new Error(`cPanel API Authentication Failed (401): ${authErrorMsg || 'Invalid API key or insufficient permissions. Please verify your CPANEL_API_KEY in .env file.'}`);
    }
    
    // Check if error is related to IP address requirement
    if (errorResponse) {
      const errorData = typeof errorResponse === 'object' ? errorResponse : { message: errorResponse };
      if (errorData.message && (errorData.message.includes('ip') || errorData.message.includes('IP'))) {
        throw new Error(`cPanel API Error: ${errorData.message}. IP address is required for license generation.`);
      }
    }
    
    // For other errors, check if it's an authentication-related error
    if (parsedReason && (parsedReason.toLowerCase().includes('auth') || parsedReason.toLowerCase().includes('key') || parsedReason.toLowerCase().includes('invalid') || parsedReason.toLowerCase().includes('unauthorized'))) {
      throw new Error(`cPanel API Authentication Error: ${parsedReason}`);
    }
    
    // For status="0" errors, throw with reason
    if (parsedReason) {
      throw new Error(`cPanel API Error: ${parsedReason}`);
    }
    
    // Fallback to mock if API fails (only for non-authentication errors)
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

  // Convert orderId to ObjectId if it's a string and valid, otherwise set to null
  let orderIdObj = null;
  if (orderId) {
    try {
      // Try to convert string to ObjectId if it's a valid ObjectId string
      const mongoose = await import('mongoose');
      if (mongoose.default.Types.ObjectId.isValid(orderId)) {
        orderIdObj = new mongoose.default.Types.ObjectId(orderId);
      } else {
        // If it's not a valid ObjectId format, set to null
        orderIdObj = null;
      }
    } catch (error) {
      // If conversion fails, set to null
      orderIdObj = null;
    }
  }

  // Save mock license to database with IP address
  const license = await License.create({
    licenseKey,
    product,
    orderId: orderIdObj,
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

/**
 * Expire/Remove a cPanel license from Manage2 portal
 * @param {string} licenseKey - The license key to expire (e.g., "L96070601")
 * @param {string} ipAddress - The IP address associated with the license
 * @returns {Promise<{success: boolean, message?: string, error?: string}>}
 */
export const expireLicense = async (licenseKey, ipAddress) => {
  let apiKey = process.env.CPANEL_API_KEY;
  const cpanelUser = process.env.CPANEL_USER;
  const cpanelPassword = process.env.CPANEL_PASSWORD;
  const cpanelPickup = process.env.CPANEL_PICKUP;
  const cpanelService = process.env.CPANEL_SERVICE || 'M2API';

  // If no API key but we have credentials, try to get one
  if ((!apiKey || apiKey === 'your_cpanel_api_key') && cpanelUser && cpanelPassword && cpanelPickup) {
    try {
      apiKey = await getApiKeyFromRegistration(cpanelUser, cpanelPassword, cpanelPickup, cpanelService);
    } catch (regError) {
      console.error('❌ Failed to get API key for license expiration:', regError.message);
      return {
        success: false,
        error: 'Failed to authenticate with cPanel API'
      };
    }
  }

  if (!apiKey || apiKey === 'your_cpanel_api_key') {
    console.log('⚠️  CPANEL_API_KEY not configured, skipping Manage2 license expiration');
    return {
      success: false,
      error: 'cPanel API key not configured'
    };
  }

  try {
    // Extract numeric license ID from license key (e.g., "L96070601" -> "96070601")
    const licenseId = licenseKey.startsWith('L') ? licenseKey.substring(1) : licenseKey;

    // Build query parameters for license expiration
    // According to cPanel API docs: XMLlicenseExpire.cgi requires:
    // - liscid (required): The license ID (numeric)
    // - reason (recommended): Reason for expiration
    // - expcode (optional): Expiration code (normal, noverify, etc.) - defaults to "normal"
    // - apikey (required): API key for authentication
    const params = new URLSearchParams({
      apikey: apiKey,
      liscid: licenseId, // Use 'liscid' parameter (not 'licenseid')
      reason: 'Normal Cancellation - No Security Risk', // Recommended reason
      expcode: 'normal' // Expiration code (normal, noverify, nocomplete, etc.)
    });

    // Add output format for JSON response
    params.append('output', 'json');

    if (cpanelUser) {
      params.append('user', cpanelUser);
    }

    console.log('🗑️  Calling cPanel API to expire license...');
    console.log(`   Endpoint: https://manage2.cpanel.net/XMLlicenseExpire.cgi`);
    console.log(`   License Key: ${licenseKey} (ID: ${licenseId})`);
    console.log(`   IP Address: ${ipAddress || 'N/A'}`);
    console.log(`   Parameters: liscid=${licenseId}, reason=Normal Cancellation - No Security Risk, expcode=normal`);

    try {
      // Try with API key in query parameter first (standard method)
      let response;
      try {
        response = await axios.get(
          `https://manage2.cpanel.net/XMLlicenseExpire.cgi?${params.toString()}`,
          {
            headers: {
              'Accept': 'application/json, application/xml, text/xml'
            }
          }
        );
      } catch (authError) {
        // If API key method fails, try with Basic Auth (like registration)
        if (cpanelUser && cpanelPassword && authError.response?.status === 401) {
          console.log('⚠️  API key method failed, trying Basic Auth...');
          const basicAuth = Buffer.from(`${cpanelUser}:${cpanelPassword}`).toString('base64');
          
          // Remove apikey from params, use Basic Auth instead
          const authParams = new URLSearchParams({
            liscid: licenseId,
            reason: 'Normal Cancellation - No Security Risk',
            expcode: 'normal',
            output: 'json'
          });
          
          response = await axios.get(
            `https://manage2.cpanel.net/XMLlicenseExpire.cgi?${authParams.toString()}`,
            {
              headers: {
                'Accept': 'application/json, application/xml, text/xml',
                'Authorization': `Basic ${basicAuth}`
              }
            }
          );
        } else {
          throw authError;
        }
      }

      let responseData = response.data;
      
      // Log raw response for debugging
      console.log('📥 Raw API response:', typeof responseData === 'string' ? responseData.substring(0, 500) : JSON.stringify(responseData).substring(0, 500));
      
      // Parse XML if needed (API may return XML even with output=json)
      if (typeof responseData === 'string' && responseData.trim().startsWith('<')) {
        const parser = new XMLParser({
          ignoreAttributes: false,
          attributeNamePrefix: '',
          parseAttributeValue: true
        });
        responseData = parser.parse(responseData);
        console.log('📄 Parsed XML response:', JSON.stringify(responseData, null, 2));
      }

      // Check for XML format response (XMLlicenseExpire element)
      if (responseData.XMLlicenseExpire) {
        const xmlResponse = responseData.XMLlicenseExpire;
        if (xmlResponse.status === '1' || xmlResponse.status === 1 || xmlResponse.status === true) {
          console.log(`✅ License ${licenseKey} expired successfully in Manage2`);
          return {
            success: true,
            message: xmlResponse.reason || 'License expired successfully'
          };
        } else {
          throw new Error(xmlResponse.reason || 'Failed to expire license');
        }
      }
      
      // Check for JSON format response (direct status check)
      if (responseData.status === 1 || responseData.status === '1' || responseData.status === true) {
        console.log(`✅ License ${licenseKey} expired successfully in Manage2`);
        return {
          success: true,
          message: responseData.reason || 'License expired successfully'
        };
      }
      
      // If status is 0 or false, it's a failure
      if (responseData.status === 0 || responseData.status === '0' || responseData.status === false) {
        throw new Error(responseData.reason || 'Failed to expire license');
      }
      
      // Log the full response for debugging if we get here
      console.error('❌ Unexpected response format. Full response:', JSON.stringify(responseData, null, 2));
      console.error('❌ Response type:', typeof responseData);
      console.error('❌ Response keys:', Object.keys(responseData || {}));
      
      // Try to extract any useful information from the response
      if (responseData && typeof responseData === 'object') {
        // Check if there's any nested structure
        for (const key in responseData) {
          if (responseData[key] && typeof responseData[key] === 'object') {
            const nested = responseData[key];
            if (nested.status === 1 || nested.status === '1') {
              console.log(`✅ Found success in nested structure: ${key}`);
              return {
                success: true,
                message: nested.reason || 'License expired successfully'
              };
            }
          }
        }
      }
      
      throw new Error(`Unexpected response format from cPanel API. Response: ${JSON.stringify(responseData)}`);
      
    } catch (error) {
      const errorResponse = error.response?.data;
      console.error('❌ Error expiring license in Manage2:', error.message);
      
      // Parse XML error response if present
      if (typeof errorResponse === 'string' && errorResponse.trim().startsWith('<')) {
        try {
          const parser = new XMLParser();
          const parsedError = parser.parse(errorResponse);
          if (parsedError.XMLlicenseExpire) {
            const xmlError = parsedError.XMLlicenseExpire;
            const errorReason = xmlError.reason || 'Failed to expire license';
            console.error('cPanel API Error:', errorReason);
            return {
              success: false,
              error: errorReason
            };
          }
        } catch (parseError) {
          // If parsing fails, use original error
        }
      }
      
      return {
        success: false,
        error: error.message || 'Failed to expire license in Manage2'
      };
    }
  } catch (error) {
    console.error('❌ Error expiring license in Manage2:', error.message);
    // Don't throw - allow subscription cancellation to proceed even if Manage2 API fails
    return {
      success: false,
      error: error.message || 'Failed to expire license in Manage2'
    };
  }
};

/**
 * Reactivate an expired license in Manage2 portal
 * Uses XMLlicenseReActivate.cgi endpoint
 * @param {string} licenseKey - The license key to reactivate (e.g., "L96321733")
 * @returns {Promise<{success: boolean, licenseKey?: string, error?: string}>}
 */
export const reactivateLicenseInManage2 = async (licenseKey) => {
  let apiKey = process.env.CPANEL_API_KEY;
  const cpanelUser = process.env.CPANEL_USER;
  const cpanelPassword = process.env.CPANEL_PASSWORD;
  const cpanelPickup = process.env.CPANEL_PICKUP;
  const cpanelService = process.env.CPANEL_SERVICE || 'M2API';

  if (!licenseKey) {
    return {
      success: false,
      error: 'License key is required for reactivation'
    };
  }

  // If no API key but we have credentials, try to get one
  if ((!apiKey || apiKey === 'your_cpanel_api_key') && cpanelUser && cpanelPassword && cpanelPickup) {
    try {
      apiKey = await getApiKeyFromRegistration(cpanelUser, cpanelPassword, cpanelPickup, cpanelService);
    } catch (regError) {
      console.error('❌ Failed to get API key for license reactivation:', regError.message);
      return {
        success: false,
        error: 'Failed to authenticate with cPanel API'
      };
    }
  }

  if (!apiKey || apiKey === 'your_cpanel_api_key') {
    console.log('⚠️  CPANEL_API_KEY not configured, skipping Manage2 license reactivation');
    return {
      success: false,
      error: 'cPanel API key not configured'
    };
  }

  try {
    // Extract numeric license ID from license key (e.g., "L96321733" -> "96321733")
    const licenseId = licenseKey.startsWith('L') ? licenseKey.substring(1) : licenseKey;

    // Build query parameters for license reactivation
    // According to cPanel API docs: XMLlicenseReActivate.cgi requires:
    // - liscid (required): The license ID (numeric)
    // - force (optional): Force reactivate (0 or 1, defaults to 0)
    // - dryrun (optional): Show info without reactivating (0 or 1, defaults to 1, but we want 0 to actually reactivate)
    const params = new URLSearchParams({
      apikey: apiKey,
      liscid: licenseId, // Use 'liscid' parameter
      force: '0', // Don't force reactivate
      dryrun: '0' // Actually reactivate (not just show info)
    });

    // Add output format for JSON response
    params.append('output', 'json');

    if (cpanelUser) {
      params.append('user', cpanelUser);
    }

    console.log('🔄 Calling cPanel API to reactivate license...');
    console.log(`   Endpoint: https://manage2.cpanel.net/XMLlicenseReActivate.cgi`);
    console.log(`   License Key: ${licenseKey} (ID: ${licenseId})`);

    try {
      const response = await axios.get(
        `https://manage2.cpanel.net/XMLlicenseReActivate.cgi?${params.toString()}`,
        {
          headers: {
            'Accept': 'application/json, application/xml, text/xml'
          }
        }
      );

      let responseData = response.data;
      
      // Log raw response for debugging
      console.log('📥 Raw API response:', typeof responseData === 'string' ? responseData.substring(0, 500) : JSON.stringify(responseData).substring(0, 500));
      
      // Parse XML if needed (API may return XML even with output=json)
      if (typeof responseData === 'string' && responseData.trim().startsWith('<')) {
        const parser = new XMLParser({
          ignoreAttributes: false,
          attributeNamePrefix: '',
          parseAttributeValue: true
        });
        responseData = parser.parse(responseData);
        console.log('📄 Parsed XML response:', JSON.stringify(responseData, null, 2));
      }

      // Check for XML format response (XMLlicenseReActivate element)
      if (responseData.XMLlicenseReActivate) {
        const xmlResponse = responseData.XMLlicenseReActivate;
        if (xmlResponse.status === '1' || xmlResponse.status === 1 || xmlResponse.status === true) {
          console.log(`✅ License ${licenseKey} reactivated successfully in Manage2`);
          return {
            success: true,
            licenseKey: licenseKey, // Return the same license key (it's reactivated, not a new one)
            message: xmlResponse.reason || 'License reactivated successfully'
          };
        } else {
          throw new Error(xmlResponse.reason || 'Failed to reactivate license');
        }
      }
      
      // Check for JSON format response (direct status check)
      if (responseData.status === 1 || responseData.status === '1' || responseData.status === true) {
        console.log(`✅ License ${licenseKey} reactivated successfully in Manage2`);
        return {
          success: true,
          licenseKey: licenseKey, // Return the same license key
          message: responseData.reason || 'License reactivated successfully'
        };
      }
      
      // If status is 0 or false, it's a failure
      if (responseData.status === 0 || responseData.status === '0' || responseData.status === false) {
        throw new Error(responseData.reason || 'Failed to reactivate license');
      }
      
      // Log the full response for debugging if we get here
      console.error('❌ Unexpected response format. Full response:', JSON.stringify(responseData, null, 2));
      throw new Error('Unexpected response format from cPanel API');
      
    } catch (error) {
      const errorResponse = error.response?.data;
      console.error('❌ Error reactivating license in Manage2:', error.message);
      
      // Parse XML error response if present
      if (typeof errorResponse === 'string' && errorResponse.trim().startsWith('<')) {
        try {
          const parser = new XMLParser();
          const parsedError = parser.parse(errorResponse);
          if (parsedError.XMLlicenseReActivate) {
            const xmlError = parsedError.XMLlicenseReActivate;
            const errorReason = xmlError.reason || 'Failed to reactivate license';
            console.error('cPanel API Error:', errorReason);
            return {
              success: false,
              error: errorReason
            };
          }
        } catch (parseError) {
          // If parsing fails, use original error
        }
      }
      
      return {
        success: false,
        error: error.message || 'Failed to reactivate license in Manage2'
      };
    }
  } catch (error) {
    console.error('❌ Error reactivating license in Manage2:', error.message);
    return {
      success: false,
      error: error.message || 'Failed to reactivate license in Manage2'
    };
  }
};

