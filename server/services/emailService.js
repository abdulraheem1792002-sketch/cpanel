import nodemailer from 'nodemailer';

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
 * Send license confirmation email
 * @param {string} userEmail - User's email address
 * @param {string} licenseKey - Generated license key
 * @param {string} product - Product type ('admin' or 'pro')
 * @param {number} amount - Amount paid
 * @param {string} ipAddress - IP address the license is bound to
 */
export const sendLicenseEmail = async (userEmail, licenseKey, product, amount, ipAddress) => {
  const transporter = createTransporter();

  const productName = product === 'admin' ? 'Admin' : 'Pro';
  const emailContent = {
    from: `"License Pal" <${process.env.EMAIL_USER || 'info@licensepal.co'}>`,
    to: userEmail,
    subject: 'Your cPanel License - License Pal',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #ff6b35; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 5px 5px; }
          .license-box { background: white; border: 2px solid #ff6b35; padding: 15px; margin: 20px 0; border-radius: 5px; text-align: center; }
          .license-key { font-size: 18px; font-weight: bold; color: #ff6b35; letter-spacing: 2px; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>License Pal</h1>
          </div>
          <div class="content">
            <h2>Thank you for your purchase!</h2>
            <p>Your cPanel ${productName} license has been generated successfully.</p>
            
            <div class="license-box">
              <p><strong>License Key:</strong></p>
              <p class="license-key">${licenseKey}</p>
            </div>
            
            <p><strong>Product:</strong> ${productName} License</p>
            <p><strong>Amount Paid:</strong> $${amount.toFixed(2)}</p>
            <p><strong>Bound IP Address:</strong> ${ipAddress || 'Not specified'}</p>
            
            <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 12px; margin: 20px 0; border-radius: 4px;">
              <p style="margin: 0;"><strong>⚠️ Important:</strong> This license is bound to the IP address <strong>${ipAddress || 'N/A'}</strong>. It can only be used on the server with this IP address.</p>
            </div>
            
            <p>Please save this license key in a secure location. You can use it to activate your cPanel license on the server with IP address ${ipAddress || 'specified during checkout'}.</p>
            
            <p>If you have any questions, please contact our support team.</p>
            
            <div class="footer">
              <p>© ${new Date().getFullYear()} License Pal. All rights reserved.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `,
    text: `
      Thank you for your purchase!
      
      Your cPanel ${productName} license has been generated successfully.
      
      License Key: ${licenseKey}
      Product: ${productName} License
      Amount Paid: $${amount.toFixed(2)}
      Bound IP Address: ${ipAddress || 'Not specified'}
      
      IMPORTANT: This license is bound to IP address ${ipAddress || 'N/A'}. It can only be used on the server with this IP address.
      
      Please save this license key in a secure location.
      
      © ${new Date().getFullYear()} License Pal. All rights reserved.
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
    console.log('📧 License Key:', licenseKey);
    console.log('📧 Product:', productName);
    console.log('📧 Amount:', `$${amount.toFixed(2)}`);
    return { success: true, messageId: 'console-log' };
  }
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
  const productName = product === 'admin' ? 'Admin' : 'Pro';
  const daysUntilRenewal = Math.ceil((nextBillingDate - new Date()) / (1000 * 60 * 60 * 24));

  const emailContent = {
    from: `"License Pal" <${process.env.EMAIL_USER || 'info@licensepal.co'}>`,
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
            <h1>License Pal</h1>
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
              <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/subscriptions" class="button">Pay Now</a>
            </p>
            ` : ''}
            
            <p>If you have any questions or need to update your payment method, please contact our support team.</p>
            
            <div class="footer">
              <p>© ${new Date().getFullYear()} License Pal. All rights reserved.</p>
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
      
      © ${new Date().getFullYear()} License Pal. All rights reserved.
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
  const productName = product === 'admin' ? 'Admin' : 'Pro';

  const emailContent = {
    from: `"License Pal" <${process.env.EMAIL_USER || 'info@licensepal.co'}>`,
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
            <h1>License Pal</h1>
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
              <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/subscriptions" class="button">Pay Now</a>
            </p>
            ` : ''}
            
            <p>If you have any questions, please contact our support team immediately.</p>
            
            <div class="footer">
              <p>© ${new Date().getFullYear()} License Pal. All rights reserved.</p>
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
      
      © ${new Date().getFullYear()} License Pal. All rights reserved.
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
  const productName = product === 'admin' ? 'Admin' : 'Pro';

  const emailContent = {
    from: `"License Pal" <${process.env.EMAIL_USER || 'info@licensepal.co'}>`,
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
              <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/subscriptions" class="button">Update Payment Now</a>
            </p>
            
            <p><strong>If you do not take action, your license will be cancelled and your service will be interrupted.</strong></p>
            
            <p>If you have any questions, please contact our support team immediately.</p>
            
            <div class="footer">
              <p>© ${new Date().getFullYear()} License Pal. All rights reserved.</p>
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
      
      © ${new Date().getFullYear()} License Pal. All rights reserved.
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

