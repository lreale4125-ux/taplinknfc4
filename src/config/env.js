require('dotenv').config();

// Validazione variabili d'ambiente critiche
const requiredEnvVars = [
  'JWT_SECRET',
  'DATABASE_PATH',
  'CORS_ORIGIN'
];

const missing = requiredEnvVars.filter(key => !process.env[key]);

if (missing.length > 0) {
  console.error('❌ Missing required environment variables:', missing.join(', '));
  process.exit(1);
}

// Validazione JWT_SECRET (deve essere lungo e sicuro)
if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
  console.warn('⚠️  WARNING: JWT_SECRET should be at least 32 characters long for production');
}

module.exports = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: process.env.PORT || 3001,
  JWT_SECRET: process.env.JWT_SECRET,
  DATABASE_PATH: process.env.DATABASE_PATH,
  CORS_ORIGIN: process.env.CORS_ORIGIN,
  OPENCAGE_API_KEY: process.env.OPENCAGE_API_KEY,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  MOTIVATIONAL_URL: process.env.MOTIVATIONAL_URL,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
};

