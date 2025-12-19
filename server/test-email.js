/**
 * Test Email Configuration
 * Run this script to test if your email settings are working
 * Usage: node test-email.js
 */

import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env from the server directory
dotenv.config({ path: join(__dirname, '.env') });

const testEmail = async () => {
  console.log('📧 Testing Email Configuration...\n');

  // Check environment variables
  console.log('Environment Variables:');
  console.log('  EMAIL_HOST:', process.env.EMAIL_HOST || 'NOT SET');
  console.log('  EMAIL_PORT:', process.env.EMAIL_PORT || 'NOT SET');
  console.log('  EMAIL_USER:', process.env.EMAIL_USER ? process.env.EMAIL_USER.substring(0, 3) + '***' : 'NOT SET');
  console.log('  EMAIL_PASS:', process.env.EMAIL_PASS ? '***' : 'NOT SET');
  console.log('');

  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.error('❌ Email configuration incomplete!');
    console.error('   Please set EMAIL_USER and EMAIL_PASS in your .env file');
    process.exit(1);
  }

  // Create transporter
  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.office365.com',
    port: parseInt(process.env.EMAIL_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });

  // Test connection
  try {
    console.log('🔍 Testing SMTP connection...');
    await transporter.verify();
    console.log('✅ SMTP connection successful!\n');
  } catch (error) {
    console.error('❌ SMTP connection failed!');
    console.error('   Error:', error.message);
    console.error('\n💡 Common issues:');
    console.error('   1. Wrong password - Office 365 may require an App Password');
    console.error('   2. Account security settings blocking access');
    console.error('   3. Wrong EMAIL_HOST or EMAIL_PORT');
    console.error('   4. Network/firewall blocking SMTP port 587');
    process.exit(1);
  }

  // Try sending a test email
  try {
    console.log('📤 Sending test email...');
    const testEmailAddress = process.env.EMAIL_USER; // Send to yourself
    const info = await transporter.sendMail({
      from: `"License Pal Test" <${process.env.EMAIL_USER}>`,
      to: testEmailAddress,
      subject: 'Test Email from License Pal',
      text: 'This is a test email to verify your email configuration is working correctly.',
      html: '<p>This is a test email to verify your email configuration is working correctly.</p>'
    });

    console.log('✅ Test email sent successfully!');
    console.log('   Message ID:', info.messageId);
    console.log('   Sent to:', testEmailAddress);
    console.log('\n📬 Please check your inbox (and spam folder) for the test email.');
  } catch (error) {
    console.error('❌ Failed to send test email!');
    console.error('   Error:', error.message);
    console.error('\n💡 Troubleshooting:');
    console.error('   1. Check if EMAIL_USER and EMAIL_PASS are correct');
    console.error('   2. For Office 365: Use an App Password instead of regular password');
    console.error('   3. Check Office 365 security settings');
    console.error('   4. Verify SMTP is enabled for your account');
    process.exit(1);
  }
};

testEmail().catch(console.error);

