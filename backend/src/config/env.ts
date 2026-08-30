import path from 'path';

// ──── Core ────
export const PORT = parseInt(process.env.PORT || '4000', 10);
export const NODE_ENV = process.env.NODE_ENV || 'development';
export const IS_PROD = NODE_ENV === 'production';
export const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// ──── Database ────
export const DATABASE_URL = process.env.DATABASE_URL || '';

// ──── JWT ────
export const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'dev-access-secret-change-me';
export const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-me';
export const JWT_2FA_SECRET = process.env.JWT_2FA_SECRET || 'dev-2fa-secret-change-me';
export const ACCESS_TOKEN_EXPIRY = '15m';
export const REFRESH_TOKEN_EXPIRY = '7d';

// ──── Internal Cron ────
export const INTERNAL_CRON_SECRET = process.env.INTERNAL_CRON_SECRET || '';

// ──── Opt-in Integrations ────
// Razorpay
export const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
export const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
export const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || '';
export const razorpayEnabled = Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);

// Email / SMTP
export const SMTP_HOST = process.env.SMTP_HOST || '';
export const SMTP_PORT = parseInt(process.env.SMTP_PORT || '587', 10);
export const SMTP_USER = process.env.SMTP_USER || '';
export const SMTP_PASS = process.env.SMTP_PASS || '';
export const SMTP_FROM = process.env.SMTP_FROM || 'GroceryOS <noreply@groceryos.com>';
export const emailEnabled = Boolean(SMTP_HOST && SMTP_USER);

// Twilio SMS
export const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID || '';
export const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || '';
export const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER || '';
export const smsEnabled = Boolean(TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN);

// Cloudinary
export const CLOUDINARY_URL = process.env.CLOUDINARY_URL || '';
export const cloudinaryEnabled = Boolean(CLOUDINARY_URL);

// Sentry
export const SENTRY_DSN = process.env.SENTRY_DSN || '';
export const sentryEnabled = Boolean(SENTRY_DSN);

// Google OAuth
export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
export const googleAuthEnabled = Boolean(GOOGLE_CLIENT_ID);

// ──── Uploads (local fallback) ────
export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
