require('dotenv').config();

const parseOrigins = (raw) => {
  if (!raw) return ['http://localhost:5173'];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret:
    process.env.JWT_SECRET ||
    (process.env.NODE_ENV === 'production'
      ? ''
      : 'dev-only-paris-holidays-jwt-secret-change-in-production'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  clientOrigins: parseOrigins(process.env.CLIENT_URL),
  whatsappBusinessNumber: (process.env.WHATSAPP_BUSINESS_NUMBER || '919061445958').replace(/\D/g, ''),
  maxUploadSizeBytes: (Number(process.env.MAX_UPLOAD_SIZE_MB) || 5) * 1024 * 1024,
};

if (env.isProduction && (!env.jwtSecret || env.jwtSecret.length < 24)) {
  throw new Error('FATAL: JWT_SECRET must be set to at least 24 characters in production.');
}

module.exports = env;
