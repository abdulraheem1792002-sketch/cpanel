import { TransactionalEmailsApi, SendSmtpEmail } from '@getbrevo/brevo';
import crypto from 'crypto';

/**
 * Get frontend URL for email links
 * Handles comma-separated URLs (uses first one for email links)
 */
const getFrontendUrl = () => {
  let frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  if (frontendUrl.includes(',')) {
    // If multiple URLs, use the first one for email links
    frontendUrl = frontendUrl.split(',')[0].trim();
  }
  // Remove trailing slash
  return frontendUrl.replace(/\/$/, '');
};

/**
 * Initialize Brevo API client
 */
const getBrevoClient = () => {
  // If API key is not configured, return null (emails will be logged only)
  if (!process.env.BREVO_API_KEY) {
    console.log('⚠️  Brevo API key not configured. Emails will be logged to console only.');
    return null;
  }

  // Create API instance and set API key
  const apiInstance = new TransactionalEmailsApi();
  apiInstance.authentications.apiKey.apiKey = process.env.BREVO_API_KEY;
  return apiInstance;
};

/**
 * Send email using Brevo API
 * @param {Object} emailData - Email data { to, subject, html, text, from }
 * @returns {Promise<Object>} Result object with success status
 */
const sendEmailViaBrevo = async (emailData) => {
  const apiInstance = getBrevoClient();
  
  if (!apiInstance) {
    // Log email content to console if email service is not configured
    console.log('📧 Email would be sent to:', emailData.to);
    console.log('📧 Subject:', emailData.subject);
    return { success: true, messageId: 'console-log' };
  }

  try {
    // Validate required fields
    if (!emailData.to || !emailData.to.trim()) {
      console.error('❌ Email sending failed: recipient email is required');
      return { success: false, error: 'Recipient email is required' };
    }

    if (!emailData.subject || !emailData.subject.trim()) {
      console.error('❌ Email sending failed: subject is required');
      return { success: false, error: 'Email subject is required' };
    }

    if (!emailData.html || !emailData.html.trim()) {
      console.error('❌ Email sending failed: HTML content is required');
      return { success: false, error: 'HTML content is required' };
    }

    const sendSmtpEmail = new SendSmtpEmail();
    sendSmtpEmail.to = [{ email: emailData.to.trim() }];
    sendSmtpEmail.subject = emailData.subject.trim();
    sendSmtpEmail.htmlContent = emailData.html;
    sendSmtpEmail.textContent = emailData.text || emailData.html.replace(/<[^>]*>/g, ''); // Fallback to stripped HTML if no text
    sendSmtpEmail.sender = {
      name: (emailData.fromName || 'Cpanelforless').trim(),
      email: (emailData.from || process.env.EMAIL_FROM || 'info@cpanelforless.com').trim()
    };

    console.log(`📤 Sending email via Brevo API to: ${sendSmtpEmail.to[0].email}`);
    console.log(`📤 Subject: ${sendSmtpEmail.subject}`);
    console.log(`📤 From: ${sendSmtpEmail.sender.name} <${sendSmtpEmail.sender.email}>`);
    console.log(`📤 HTML content length: ${sendSmtpEmail.htmlContent.length} characters`);
    console.log(`📤 Text content length: ${sendSmtpEmail.textContent.length} characters`);

    const data = await apiInstance.sendTransacEmail(sendSmtpEmail);
    console.log('✅ Email sent via Brevo API:', data.messageId);
    return { success: true, messageId: data.messageId };
  } catch (error) {
    console.error('❌ Email sending failed:', error);
    console.error('❌ Error type:', error.constructor?.name);
    console.error('❌ Error message:', error.message);
    if (error.response) {
      console.error('❌ Error response status:', error.response.status);
      console.error('❌ Error response body:', JSON.stringify(error.response.body, null, 2));
    }
    if (error.body) {
      console.error('❌ Error body:', JSON.stringify(error.body, null, 2));
    }
    if (error.response?.body) {
      console.error('❌ Error response body (detailed):', JSON.stringify(error.response.body, null, 2));
    }
    return { success: false, error: error.message || 'Unknown error' };
  }
};

/**
 * Send consolidated email with multiple licenses
 * @param {string} userEmail - User's email address
 * @param {Array} licenses - Array of license objects {productId, productName, licenseKey, ipAddress, price}
 * @param {number} totalAmount - Total amount paid
 * @param {boolean} isRenewal - Whether this is a renewal email
 */
export const sendMultipleLicensesEmail = async (userEmail, licenses, totalAmount, isRenewal = false) => {
  // Validate inputs
  if (!userEmail || !userEmail.trim()) {
    console.error('❌ Cannot send license email: userEmail is required');
    return { success: false, error: 'User email is required' };
  }

  if (!licenses || licenses.length === 0) {
    console.error('❌ Cannot send license email: no licenses provided');
    return { success: false, error: 'No licenses provided' };
  }

  // Validate each license has required fields
  for (let i = 0; i < licenses.length; i++) {
    const license = licenses[i];
    if (!license.licenseKey || !license.licenseKey.trim()) {
      console.error(`❌ Cannot send license email: license ${i + 1} is missing licenseKey`);
      return { success: false, error: `License ${i + 1} is missing licenseKey` };
    }
    if (!license.productName || !license.productName.trim()) {
      console.error(`❌ Cannot send license email: license ${i + 1} is missing productName`);
      return { success: false, error: `License ${i + 1} is missing productName` };
    }
  }

  const licenseCount = licenses.length;
  const subject = isRenewal 
    ? `Your cPanel License${licenseCount > 1 ? 's' : ''} Renewed - Cpanelforless`
    : `Your cPanel License${licenseCount > 1 ? 's' : ''} - Cpanelforless`;

  const headerText = isRenewal
    ? `Your cPanel license${licenseCount > 1 ? 's have' : ' has'} been renewed successfully.`
    : `Thank you for your purchase! Your cPanel license${licenseCount > 1 ? 's have' : ' has'} been generated successfully.`;

  // Generate license rows for HTML email
  const licenseRowsHtml = licenses.map((license, index) => `
    <div style="background: white; border: 2px solid #ff6b35; padding: 15px; margin: 15px 0; border-radius: 5px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; border-bottom: 1px solid #eee; padding-bottom: 10px;">
        <span style="font-weight: bold; color: #333;">License ${index + 1}: ${license.productName}</span>
        <span style="color: #666;">$${(license.price || 0).toFixed(2)}/mo</span>
      </div>
      <div style="margin: 10px 0;">
        <p style="margin: 5px 0; color: #666; font-size: 14px;"><strong>License Key:</strong></p>
        <p style="font-size: 16px; font-weight: bold; color: #ff6b35; letter-spacing: 1px; background: #fff5f0; padding: 10px; border-radius: 4px; word-break: break-all;">${license.licenseKey}</p>
      </div>
      <div style="margin: 10px 0;">
        <p style="margin: 5px 0; color: #666; font-size: 14px;"><strong>Bound IP Address:</strong></p>
        <p style="font-size: 14px; font-weight: bold; color: #333; background: #f5f5f5; padding: 8px; border-radius: 4px;">${license.ipAddress}</p>
      </div>
    </div>
  `).join('');

  // Generate license rows for plain text email
  const licenseRowsText = licenses.map((license, index) => `
License ${index + 1}: ${license.productName}
  License Key: ${license.licenseKey}
  Bound IP Address: ${license.ipAddress}
  Price: $${(license.price || 0).toFixed(2)}/mo
`).join('\n');

  // Use EMAIL_FROM if set, otherwise default
  const fromEmail = process.env.EMAIL_FROM || 'info@cpanelforless.com';
  
  const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #ff6b35; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 5px 5px; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Cpanelforless</h1>
          </div>
          <div class="content">
            <h2>${isRenewal ? 'License Renewal Confirmation' : 'Thank you for your purchase!'}</h2>
            <p>${headerText}</p>
            
            <div style="background: #e8f5e9; border-left: 4px solid #4caf50; padding: 12px; margin: 20px 0; border-radius: 4px;">
              <p style="margin: 0;"><strong>📦 Order Summary:</strong> ${licenseCount} license${licenseCount > 1 ? 's' : ''}</p>
              <p style="margin: 5px 0 0 0;"><strong>💰 Total:</strong> $${totalAmount.toFixed(2)}/month (auto-renews monthly)</p>
            </div>
            
            ${licenseRowsHtml}
            
            <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 12px; margin: 20px 0; border-radius: 4px;">
              <p style="margin: 0;"><strong>⚠️ Important:</strong></p>
              <ul style="margin: 10px 0 0 0; padding-left: 20px;">
                <li>Each license is bound to its specified IP address and can only be used on that server.</li>
                <li>Your subscription will automatically renew each month.</li>
                <li>Please save these license keys in a secure location.</li>
              </ul>
            </div>
            
            <p>If you have any questions, please contact our support team.</p>
            
            <div class="footer">
              <p>© ${new Date().getFullYear()} Cpanelforless. All rights reserved.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

  const textContent = `
${isRenewal ? 'License Renewal Confirmation' : 'Thank you for your purchase!'}

${headerText}

Order Summary: ${licenseCount} license${licenseCount > 1 ? 's' : ''}
Total: $${totalAmount.toFixed(2)}/month (auto-renews monthly)

YOUR LICENSES:
${licenseRowsText}

IMPORTANT:
- Each license is bound to its specified IP address and can only be used on that server.
- Your subscription will automatically renew each month.
- Please save these license keys in a secure location.

If you have any questions, please contact our support team.

© ${new Date().getFullYear()} Cpanelforless. All rights reserved.
    `;

  try {
    console.log(`📧 Preparing to send license email to: ${userEmail}`);
    console.log(`📧 License count: ${licenses.length}`);
    console.log(`📧 Total amount: $${totalAmount.toFixed(2)}`);

    // Ensure email is trimmed and lowercase
    const normalizedEmail = userEmail.toLowerCase().trim();
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      console.error(`❌ Invalid email format: ${normalizedEmail}`);
      return { success: false, error: 'Invalid email format' };
    }

    const result = await sendEmailViaBrevo({
      to: normalizedEmail,
      subject: subject,
      html: htmlContent,
      text: textContent,
      from: fromEmail,
      fromName: 'Cpanelforless'
    });

    if (!result.success) {
      console.error(`❌ Failed to send license email to ${normalizedEmail}:`, result.error);
      if (!process.env.BREVO_API_KEY) {
        // Log email content to console if email service is not configured
        console.log('📧 Licenses:');
        licenses.forEach((lic, idx) => {
          console.log(`   ${idx + 1}. ${lic.productName}: ${lic.licenseKey} (IP: ${lic.ipAddress})`);
        });
        console.log('📧 Total:', `$${totalAmount.toFixed(2)}/mo`);
      }
    } else {
      console.log(`✅ License email sent successfully to ${normalizedEmail}`);
    }

    return result;
  } catch (error) {
    console.error('❌ Error in sendMultipleLicensesEmail:', error);
    console.error('❌ Error stack:', error.stack);
    return { success: false, error: error.message || 'Unknown error occurred' };
  }
};

/**
 * Send license confirmation email (single license - kept for backward compatibility)
 * @param {string} userEmail - User's email address
 * @param {string} licenseKey - Generated license key
 * @param {string} product - Product type ('admin' or 'pro')
 * @param {number} amount - Amount paid
 * @param {string} ipAddress - IP address the license is bound to
 */
export const sendLicenseEmail = async (userEmail, licenseKey, product, amount, ipAddress) => {
  // Use the new consolidated email function with a single license
  return sendMultipleLicensesEmail(
    userEmail,
    [{
      productId: product,
      productName: product === 'admin' ? 'cPanel Admin Cloud' : 'cPanel Pro Cloud',
      licenseKey: licenseKey,
      ipAddress: ipAddress,
      price: amount
    }],
    amount
  );
};

/**
 * Send renewal reminder email (7 days before due date)
 * @param {string} userEmail - User's email address
 * @param {string} product - Product type ('admin' or 'pro')
 * @param {Date} nextBillingDate - Next billing date
 * @param {number} amount - Amount to be charged
 * @param {string} paymentMethod - 'automatic' or 'manual'
 */
export const sendRenewalReminderEmail = async (userEmail, product, nextBillingDate, amount, paymentMethod) => {
  const productName = product === 'admin' ? 'cPanel Admin Cloud' : 'cPanel Pro Cloud';
  const daysUntilRenewal = Math.ceil((nextBillingDate - new Date()) / (1000 * 60 * 60 * 24));
  const fromEmail = process.env.EMAIL_FROM || 'info@cpanelforless.com';

  const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #ff6b35; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 5px 5px; }
          .warning-box { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 4px; }
          .info-box { background: #d1ecf1; border-left: 4px solid #0c5460; padding: 15px; margin: 20px 0; border-radius: 4px; }
          .button { display: inline-block; padding: 12px 24px; background: #ff6b35; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Cpanelforless</h1>
          </div>
          <div class="content">
            <h2>License Renewal Reminder</h2>
            <p>Your cPanel ${productName} license subscription will renew in <strong>${daysUntilRenewal} days</strong>.</p>
            
            ${paymentMethod === 'manual' ? `
            <div class="warning-box">
              <p style="margin: 0;"><strong>⚠️ Manual Payment Required:</strong></p>
              <p style="margin: 5px 0 0 0;">Please clear your payment before <strong>${new Date(nextBillingDate).toLocaleDateString()}</strong> to ensure uninterrupted service.</p>
              <p style="margin: 10px 0 0 0;"><strong>Amount Due:</strong> $${amount.toFixed(2)}</p>
            </div>
            ` : `
            <div class="info-box">
              <p style="margin: 0;"><strong>ℹ️ Automatic Renewal:</strong></p>
              <p style="margin: 5px 0 0 0;">Your subscription will automatically renew on <strong>${new Date(nextBillingDate).toLocaleDateString()}</strong>.</p>
              <p style="margin: 10px 0 0 0;"><strong>Amount to be charged:</strong> $${amount.toFixed(2)}</p>
            </div>
            `}
            
            <p><strong>Product:</strong> ${productName} License</p>
            <p><strong>Next Billing Date:</strong> ${new Date(nextBillingDate).toLocaleDateString()}</p>
            
            ${paymentMethod === 'manual' ? `
            <p style="text-align: center;">
              <a href="${getFrontendUrl()}/subscriptions" class="button">Pay Now</a>
            </p>
            ` : ''}
            
            <p>If you have any questions or need to update your payment method, please contact our support team.</p>
            
            <div class="footer">
              <p>© ${new Date().getFullYear()} Cpanelforless. All rights reserved.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

  const textContent = `
      License Renewal Reminder
      
      Your cPanel ${productName} license subscription will renew in ${daysUntilRenewal} days.
      
      ${paymentMethod === 'manual' ? `
      ⚠️ Manual Payment Required:
      Please clear your payment before ${new Date(nextBillingDate).toLocaleDateString()} to ensure uninterrupted service.
      Amount Due: $${amount.toFixed(2)}
      ` : `
      ℹ️ Automatic Renewal:
      Your subscription will automatically renew on ${new Date(nextBillingDate).toLocaleDateString()}.
      Amount to be charged: $${amount.toFixed(2)}
      `}
      
      Product: ${productName} License
      Next Billing Date: ${new Date(nextBillingDate).toLocaleDateString()}
      
      If you have any questions, please contact our support team.
      
      © ${new Date().getFullYear()} Cpanelforless. All rights reserved.
    `;

  return await sendEmailViaBrevo({
    to: userEmail,
    subject: `Your cPanel License Renewal - ${daysUntilRenewal} Days Remaining`,
    html: htmlContent,
    text: textContent,
    from: fromEmail,
    fromName: 'Cpanelforless'
  });
};

/**
 * Send renewal warning email (3 days before due date)
 * @param {string} userEmail - User's email address
 * @param {string} product - Product type ('admin' or 'pro')
 * @param {Date} nextBillingDate - Next billing date
 * @param {number} amount - Amount to be charged
 * @param {string} paymentMethod - 'automatic' or 'manual'
 */
export const sendRenewalWarningEmail = async (userEmail, product, nextBillingDate, amount, paymentMethod) => {
  const productName = product === 'admin' ? 'cPanel Admin Cloud' : 'cPanel Pro Cloud';
  const fromEmail = process.env.EMAIL_FROM || 'info@cpanelforless.com';

  const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #ff6b35; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 5px 5px; }
          .warning-box { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 4px; }
          .button { display: inline-block; padding: 12px 24px; background: #ff6b35; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Cpanelforless</h1>
          </div>
          <div class="content">
            <h2>⚠️ Renewal Reminder - 3 Days Left</h2>
            <p>Your cPanel ${productName} license subscription will renew in <strong>3 days</strong>.</p>
            
            ${paymentMethod === 'manual' ? `
            <div class="warning-box">
              <p style="margin: 0;"><strong>⚠️ Action Required:</strong></p>
              <p style="margin: 5px 0 0 0;">Please complete your payment before <strong>${new Date(nextBillingDate).toLocaleDateString()}</strong> to avoid service interruption.</p>
              <p style="margin: 10px 0 0 0;"><strong>Amount Due:</strong> $${amount.toFixed(2)}</p>
            </div>
            ` : `
            <div class="warning-box">
              <p style="margin: 0;"><strong>ℹ️ Automatic Renewal:</strong></p>
              <p style="margin: 5px 0 0 0;">Your subscription will automatically renew on <strong>${new Date(nextBillingDate).toLocaleDateString()}</strong>.</p>
              <p style="margin: 10px 0 0 0;"><strong>Amount to be charged:</strong> $${amount.toFixed(2)}</p>
            </div>
            `}
            
            <p><strong>Product:</strong> ${productName} License</p>
            <p><strong>Renewal Date:</strong> ${new Date(nextBillingDate).toLocaleDateString()}</p>
            
            ${paymentMethod === 'manual' ? `
            <p style="text-align: center;">
              <a href="${getFrontendUrl()}/subscriptions" class="button">Pay Now</a>
            </p>
            ` : ''}
            
            <p>If you have any questions, please contact our support team immediately.</p>
            
            <div class="footer">
              <p>© ${new Date().getFullYear()} Cpanelforless. All rights reserved.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

  const textContent = `
      ⚠️ Renewal Reminder - 3 Days Left
      
      Your cPanel ${productName} license subscription will renew in 3 days.
      
      ${paymentMethod === 'manual' ? `
      ⚠️ Action Required:
      Please complete your payment before ${new Date(nextBillingDate).toLocaleDateString()} to avoid service interruption.
      Amount Due: $${amount.toFixed(2)}
      ` : `
      ℹ️ Automatic Renewal:
      Your subscription will automatically renew on ${new Date(nextBillingDate).toLocaleDateString()}.
      Amount to be charged: $${amount.toFixed(2)}
      `}
      
      Product: ${productName} License
      Renewal Date: ${new Date(nextBillingDate).toLocaleDateString()}
      
      If you have any questions, please contact our support team immediately.
      
      © ${new Date().getFullYear()} Cpanelforless. All rights reserved.
    `;

  return await sendEmailViaBrevo({
    to: userEmail,
    subject: `⚠️ Important: Your License Renews in 3 Days`,
    html: htmlContent,
    text: textContent,
    from: fromEmail,
    fromName: 'Cpanelforless'
  });
};

/**
 * Send cancellation warning email (1 day before due date)
 * @param {string} userEmail - User's email address
 * @param {string} product - Product type ('admin' or 'pro')
 * @param {Date} nextBillingDate - Next billing date
 * @param {number} amount - Amount to be charged
 * @param {string} paymentMethod - 'automatic' or 'manual'
 */
export const sendCancellationWarningEmail = async (userEmail, product, nextBillingDate, amount, paymentMethod) => {
  const productName = product === 'admin' ? 'cPanel Admin Cloud' : 'cPanel Pro Cloud';
  const fromEmail = process.env.EMAIL_FROM || 'info@cpanelforless.com';

  const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #dc3545; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 5px 5px; }
          .urgent-box { background: #f8d7da; border-left: 4px solid #dc3545; padding: 15px; margin: 20px 0; border-radius: 4px; }
          .button { display: inline-block; padding: 12px 24px; background: #dc3545; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🚨 URGENT NOTICE</h1>
          </div>
          <div class="content">
            <h2>Your Subscription Will Be Cancelled Tomorrow</h2>
            <p>This is a final reminder that your cPanel ${productName} license subscription will be cancelled <strong>tomorrow</strong> if payment is not received.</p>
            
            ${paymentMethod === 'manual' ? `
            <div class="urgent-box">
              <p style="margin: 0;"><strong>🚨 URGENT ACTION REQUIRED:</strong></p>
              <p style="margin: 5px 0 0 0;">Your subscription will be cancelled on <strong>${new Date(nextBillingDate).toLocaleDateString()}</strong> if payment is not completed.</p>
              <p style="margin: 10px 0 0 0;"><strong>Amount Due:</strong> $${amount.toFixed(2)}</p>
              <p style="margin: 10px 0 0 0;">Please complete your payment immediately to avoid service interruption.</p>
            </div>
            ` : `
            <div class="urgent-box">
              <p style="margin: 0;"><strong>⚠️ Payment Issue:</strong></p>
              <p style="margin: 5px 0 0 0;">There may be an issue with your payment method. Your subscription will be cancelled on <strong>${new Date(nextBillingDate).toLocaleDateString()}</strong> if the issue is not resolved.</p>
              <p style="margin: 10px 0 0 0;"><strong>Amount to be charged:</strong> $${amount.toFixed(2)}</p>
              <p style="margin: 10px 0 0 0;">Please update your payment method immediately.</p>
            </div>
            `}
            
            <p><strong>Product:</strong> ${productName} License</p>
            <p><strong>Cancellation Date:</strong> ${new Date(nextBillingDate).toLocaleDateString()}</p>
            
            <p style="text-align: center;">
              <a href="${getFrontendUrl()}/subscriptions" class="button">Update Payment Now</a>
            </p>
            
            <p><strong>If you do not take action, your license will be cancelled and your service will be interrupted.</strong></p>
            
            <p>If you have any questions, please contact our support team immediately.</p>
            
            <div class="footer">
              <p>© ${new Date().getFullYear()} Cpanelforless. All rights reserved.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

  const textContent = `
      🚨 URGENT: Your License Will Be Cancelled Tomorrow
      
      This is a final reminder that your cPanel ${productName} license subscription will be cancelled tomorrow if payment is not received.
      
      ${paymentMethod === 'manual' ? `
      🚨 URGENT ACTION REQUIRED:
      Your subscription will be cancelled on ${new Date(nextBillingDate).toLocaleDateString()} if payment is not completed.
      Amount Due: $${amount.toFixed(2)}
      Please complete your payment immediately to avoid service interruption.
      ` : `
      ⚠️ Payment Issue:
      There may be an issue with your payment method. Your subscription will be cancelled on ${new Date(nextBillingDate).toLocaleDateString()} if the issue is not resolved.
      Amount to be charged: $${amount.toFixed(2)}
      Please update your payment method immediately.
      `}
      
      Product: ${productName} License
      Cancellation Date: ${new Date(nextBillingDate).toLocaleDateString()}
      
      If you do not take action, your license will be cancelled and your service will be interrupted.
      
      If you have any questions, please contact our support team immediately.
      
      © ${new Date().getFullYear()} Cpanelforless. All rights reserved.
    `;

  return await sendEmailViaBrevo({
    to: userEmail,
    subject: `🚨 URGENT: Your License Will Be Cancelled Tomorrow`,
    html: htmlContent,
    text: textContent,
    from: fromEmail,
    fromName: 'Cpanelforless'
  });
};

/**
 * Generate email verification token
 * @returns {string} A random verification token
 */
export const generateVerificationToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

/**
 * Send email verification email
 * @param {string} userEmail - User's email address
 * @param {string} verificationToken - The verification token
 * @param {string} userName - User's name (optional)
 */
export const sendVerificationEmail = async (userEmail, verificationToken, userName = '') => {
  const frontendUrl = getFrontendUrl();
  console.log(`📧 Verification email - Using FRONTEND_URL: ${frontendUrl}`);
  
  const verificationLink = `${frontendUrl}/verify-email?token=${verificationToken}&email=${encodeURIComponent(userEmail)}`;
  const fromEmail = process.env.EMAIL_FROM || 'info@cpanelforless.com';

  const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #ff6b35; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 5px 5px; }
          .button { display: inline-block; padding: 14px 28px; background: #ff6b35; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; font-weight: bold; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Cpanelforless</h1>
          </div>
          <div class="content">
            <h2>Welcome${userName ? ', ' + userName : ''}!</h2>
            <p>Thank you for signing up with Cpanelforless. Please verify your email address to complete your registration.</p>
            
            <p style="text-align: center;">
              <a href="${verificationLink}" class="button">Verify Email Address</a>
            </p>
            
            <p style="color: #666; font-size: 14px;">Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; background: #eee; padding: 10px; border-radius: 4px; font-size: 12px;">
              ${verificationLink}
            </p>
            
            <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 12px; margin: 20px 0; border-radius: 4px;">
              <p style="margin: 0;"><strong>⚠️ Important:</strong></p>
              <p style="margin: 5px 0 0 0;">This verification link will expire in 24 hours. If you didn't create an account with us, please ignore this email.</p>
            </div>
            
            <div class="footer">
              <p>© ${new Date().getFullYear()} Cpanelforless. All rights reserved.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

  const textContent = `
Welcome${userName ? ', ' + userName : ''}!

Thank you for signing up with Cpanelforless. Please verify your email address to complete your registration.

Click the link below to verify your email:
${verificationLink}

This verification link will expire in 24 hours. If you didn't create an account with us, please ignore this email.

© ${new Date().getFullYear()} Cpanelforless. All rights reserved.
    `;

  const result = await sendEmailViaBrevo({
    to: userEmail,
    subject: 'Verify Your Email - Cpanelforless',
    html: htmlContent,
    text: textContent,
    from: fromEmail,
    fromName: 'Cpanelforless'
  });

  if (!result.success && !process.env.BREVO_API_KEY) {
    console.log('📧 Verification link:', verificationLink);
  }

  return result;
};

/**
 * Send password reset email
 * @param {string} userEmail - User's email address
 * @param {string} resetToken - The password reset token
 * @param {string} userName - User's name (optional)
 */
export const sendPasswordResetEmail = async (userEmail, resetToken, userName = '') => {
  const frontendUrl = getFrontendUrl();
  console.log(`📧 Password reset email - Using FRONTEND_URL: ${frontendUrl}`);
  
  const resetLink = `${frontendUrl}/reset-password?token=${resetToken}&email=${encodeURIComponent(userEmail)}`;
  const fromEmail = process.env.EMAIL_FROM || 'info@cpanelforless.com';

  const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #ff6b35; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 5px 5px; }
          .button { display: inline-block; padding: 14px 28px; background: #ff6b35; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; font-weight: bold; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Cpanelforless</h1>
          </div>
          <div class="content">
            <h2>Password Reset Request</h2>
            <p>Hello${userName ? ', ' + userName : ''},</p>
            <p>We received a request to reset your password for your Cpanelforless account. Click the button below to create a new password.</p>
            
            <p style="text-align: center;">
              <a href="${resetLink}" class="button">Reset Password</a>
            </p>
            
            <p style="color: #666; font-size: 14px;">Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; background: #eee; padding: 10px; border-radius: 4px; font-size: 12px;">
              ${resetLink}
            </p>
            
            <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 12px; margin: 20px 0; border-radius: 4px;">
              <p style="margin: 0;"><strong>⚠️ Important:</strong></p>
              <p style="margin: 5px 0 0 0;">This password reset link will expire in 1 hour. If you didn't request a password reset, please ignore this email and your password will remain unchanged.</p>
            </div>
            
            <div class="footer">
              <p>© ${new Date().getFullYear()} Cpanelforless. All rights reserved.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

  const textContent = `
Password Reset Request

Hello${userName ? ', ' + userName : ''},

We received a request to reset your password for your Cpanelforless account. Click the link below to create a new password:

${resetLink}

This password reset link will expire in 1 hour. If you didn't request a password reset, please ignore this email and your password will remain unchanged.

© ${new Date().getFullYear()} Cpanelforless. All rights reserved.
    `;

  const result = await sendEmailViaBrevo({
    to: userEmail,
    subject: 'Reset Your Password - Cpanelforless',
    html: htmlContent,
    text: textContent,
    from: fromEmail,
    fromName: 'Cpanelforless'
  });

  if (!result.success && !process.env.BREVO_API_KEY) {
    console.log('📧 Reset link:', resetLink);
  }

  return result;
};
