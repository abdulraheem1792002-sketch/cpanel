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

