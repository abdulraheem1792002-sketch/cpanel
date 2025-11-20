import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envExamplePath = path.join(__dirname, 'env.example');
const envPath = path.join(__dirname, '.env');

// Check if .env already exists
if (fs.existsSync(envPath)) {
  console.log('✅ .env file already exists');
  process.exit(0);
}

// Check if env.example exists
if (!fs.existsSync(envExamplePath)) {
  console.error('❌ env.example file not found');
  process.exit(1);
}

// Read env.example and create .env
try {
  const envContent = fs.readFileSync(envExamplePath, 'utf8');
  fs.writeFileSync(envPath, envContent);
  console.log('✅ Created .env file from env.example');
  console.log('⚠️  Please edit .env and add your Stripe secret key and other credentials');
} catch (error) {
  console.error('❌ Error creating .env file:', error.message);
  process.exit(1);
}

