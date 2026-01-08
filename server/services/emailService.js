import nodemailer from 'nodemailer';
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
 * Create email transporter
 */
const createTransporter = () => {
  // If email credentials are not configured, return null (emails will be logged only)
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log('⚠️  Email service not configured. Emails will be logged to console only.');
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.office365.com',
    port: parseInt(process.env.EMAIL_PORT || '587'),
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

/**
 * Send consolidated email with multiple licenses
 * @param {string} userEmail - User's email address
 * @param {Array} licenses - Array of license objects {productId, productName, licenseKey, ipAddress, price}
 * @param {number} totalAmount - Total amount paid
 * @param {boolean} isRenewal - Whether this is a renewal email
 */
export const sendMultipleLicensesEmail = async (userEmail, licenses, totalAmount, isRenewal = false) => {
  const transporter = createTransporter();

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

  // Use EMAIL_FROM if set, otherwise use EMAIL_USER, otherwise default
  const fromEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER || 'info@cpanelforless.com';
  
  const emailContent = {
    from: `"Cpanelforless" <${fromEmail}>`,
    to: userEmail,
    subject: subject,
    html: `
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
    `,
    text: `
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
    `
  };

  if (transporter) {
    try {
      const info = await transporter.sendMail(emailContent);
      console.log('✅ License email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('❌ Email sending failed:', error);
      // Log email content to console as fallback
      console.log('📧 Email content (not sent):', emailContent);
      return { success: false, error: error.message };
    }
  } else {
    // Log email content to console if email service is not configured
    console.log('📧 Email would be sent to:', userEmail);
    console.log('📧 Licenses:');
    licenses.forEach((lic, idx) => {
      console.log(`   ${idx + 1}. ${lic.productName}: ${lic.licenseKey} (IP: ${lic.ipAddress})`);
    });
    console.log('📧 Total:', `$${totalAmount.toFixed(2)}/mo`);
    return { success: true, messageId: 'console-log' };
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
  const transporter = createTransporter();
  const productName = product === 'admin' ? 'cPanel Admin Cloud' : 'cPanel Pro Cloud';
  const daysUntilRenewal = Math.ceil((nextBillingDate - new Date()) / (1000 * 60 * 60 * 24));
  const fromEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER || 'info@cpanelforless.com';

  const emailContent = {
    from: `"Cpanelforless" <${fromEmail}>`,
    to: userEmail,
    subject: `Your cPanel License Renewal - ${daysUntilRenewal} Days Remaining`,
    html: `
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
    `,
    text: `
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
    `
  };

  if (transporter) {
    try {
      const info = await transporter.sendMail(emailContent);
      console.log('✅ Renewal reminder email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('❌ Renewal reminder email failed:', error);
      return { success: false, error: error.message };
    }
  } else {
    console.log('📧 Renewal reminder would be sent to:', userEmail);
    console.log('📧 Days until renewal:', daysUntilRenewal);
    return { success: true, messageId: 'console-log' };
  }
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
  const transporter = createTransporter();
  const productName = product === 'admin' ? 'cPanel Admin Cloud' : 'cPanel Pro Cloud';
  const fromEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER || 'info@cpanelforless.com';

  const emailContent = {
    from: `"Cpanelforless" <${fromEmail}>`,
    to: userEmail,
    subject: `⚠️ Important: Your License Renews in 3 Days`,
    html: `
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
    `,
    text: `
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
    `
  };

  if (transporter) {
    try {
      const info = await transporter.sendMail(emailContent);
      console.log('✅ Renewal warning email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('❌ Renewal warning email failed:', error);
      return { success: false, error: error.message };
    }
  } else {
    console.log('📧 Renewal warning would be sent to:', userEmail);
    return { success: true, messageId: 'console-log' };
  }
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
  const transporter = createTransporter();
  const productName = product === 'admin' ? 'cPanel Admin Cloud' : 'cPanel Pro Cloud';
  const fromEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER || 'info@cpanelforless.com';

  const emailContent = {
    from: `"Cpanelforless" <${fromEmail}>`,
    to: userEmail,
    subject: `🚨 URGENT: Your License Will Be Cancelled Tomorrow`,
    html: `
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
    `,
    text: `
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
    `
  };

  if (transporter) {
    try {
      const info = await transporter.sendMail(emailContent);
      console.log('✅ Cancellation warning email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('❌ Cancellation warning email failed:', error);
      return { success: false, error: error.message };
    }
  } else {
    console.log('📧 Cancellation warning would be sent to:', userEmail);
    return { success: true, messageId: 'console-log' };
  }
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
  const transporter = createTransporter();
  const frontendUrl = getFrontendUrl();
  console.log(`📧 Verification email - Using FRONTEND_URL: ${frontendUrl}`);
  
  const verificationLink = `${frontendUrl}/verify-email?token=${verificationToken}&email=${encodeURIComponent(userEmail)}`;
  const fromEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER || 'info@cpanelforless.com';

  const emailContent = {
    from: `"Cpanelforless" <${fromEmail}>`,
    to: userEmail,
    subject: 'Verify Your Email - Cpanelforless',
    html: `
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
    `,
    text: `
Welcome${userName ? ', ' + userName : ''}!

Thank you for signing up with Cpanelforless. Please verify your email address to complete your registration.

Click the link below to verify your email:
${verificationLink}

This verification link will expire in 24 hours. If you didn't create an account with us, please ignore this email.

© ${new Date().getFullYear()} Cpanelforless. All rights reserved.
    `
  };

  if (transporter) {
    try {
      const info = await transporter.sendMail(emailContent);
      console.log('✅ Verification email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('❌ Verification email failed:', error);
      return { success: false, error: error.message };
    }
  } else {
    console.log('📧 Verification email would be sent to:', userEmail);
    console.log('📧 Verification link:', verificationLink);
    return { success: true, messageId: 'console-log' };
  }
};

/**
 * Send password reset email
 * @param {string} userEmail - User's email address
 * @param {string} resetToken - The password reset token
 * @param {string} userName - User's name (optional)
 */
export const sendPasswordResetEmail = async (userEmail, resetToken, userName = '') => {
  const transporter = createTransporter();
  const frontendUrl = getFrontendUrl();
  console.log(`📧 Password reset email - Using FRONTEND_URL: ${frontendUrl}`);
  
  const resetLink = `${frontendUrl}/reset-password?token=${resetToken}&email=${encodeURIComponent(userEmail)}`;
  const fromEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER || 'info@cpanelforless.com';

  const emailContent = {
    from: `"Cpanelforless" <${fromEmail}>`,
    to: userEmail,
    subject: 'Reset Your Password - Cpanelforless',
    html: `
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
    `,
    text: `
Password Reset Request

Hello${userName ? ', ' + userName : ''},

We received a request to reset your password for your Cpanelforless account. Click the link below to create a new password:

${resetLink}

This password reset link will expire in 1 hour. If you didn't request a password reset, please ignore this email and your password will remain unchanged.

© ${new Date().getFullYear()} Cpanelforless. All rights reserved.
    `
  };

  if (transporter) {
    try {
      const info = await transporter.sendMail(emailContent);
      console.log('✅ Password reset email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('❌ Password reset email failed:', error);
      return { success: false, error: error.message };
    }
  } else {
    console.log('📧 Password reset email would be sent to:', userEmail);
    console.log('📧 Reset link:', resetLink);
    return { success: true, messageId: 'console-log' };
  }
};
