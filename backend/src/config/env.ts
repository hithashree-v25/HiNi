import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

const candidateEnvPaths = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../.env'),
  path.resolve(process.cwd(), 'backend/.env')
];

for (const envPath of candidateEnvPaths) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

const rawClientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const allowedOrigins = rawClientUrl
  .split(',')
  .map(origin => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: allowedOrigins[0] || 'http://localhost:5173',
  allowedOrigins,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/hini',
  jwtSecret: process.env.JWT_SECRET || 'hini_super_secret_jwt_key_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  storageProvider: process.env.STORAGE_PROVIDER || 'local',
  storageLocalDir: process.env.STORAGE_LOCAL_DIR || 'uploads',
  emailProvider: process.env.EMAIL_PROVIDER || 'development',
  smsProvider: process.env.SMS_PROVIDER || 'development',
  whatsappProvider: process.env.WHATSAPP_PROVIDER || 'development',
  paymentProvider: process.env.PAYMENT_PROVIDER || 'simulated',
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || ''
};
