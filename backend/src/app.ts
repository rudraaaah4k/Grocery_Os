import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { FRONTEND_URL } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import routes from './routes';
import { rawLogger } from './config/logger';
import pinoHttp from 'pino-http';
import * as Sentry from '@sentry/node';
import { nodeProfilingIntegration } from '@sentry/profiling-node';

if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    integrations: [
      nodeProfilingIntegration(),
    ],
    tracesSampleRate: 1.0,
    profilesSampleRate: 1.0,
  });
}

const app = express();

// ──── Middleware ────
const allowedOrigins = FRONTEND_URL.split(',').map(url => url.trim());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Request logging using pino-http
app.use(pinoHttp({ 
  logger: rawLogger,
  redact: ['req.headers.authorization', 'req.headers.cookie']
}));

// ──── Static uploads (local fallback for Cloudinary) ────
app.use('/uploads', express.static('uploads'));

// ──── API Routes ────
app.use('/api', routes);

// ──── Root Route ────
app.get('/', (_req, res) => {
  res.send('GroceryOS Backend is running. Access API at /api or /health');
});

// ──── Health check ────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ──── Error handler (must be last) ────
if (process.env.SENTRY_DSN) {
  Sentry.setupExpressErrorHandler(app);
}
app.use(errorHandler);

export default app;
