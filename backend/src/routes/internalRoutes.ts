import { Router, Request, Response, NextFunction } from 'express';
import { processRecurringOrders } from '../controllers/internalController';
import { createError } from '../middleware/errorHandler';

const router = Router();

// Internal Cron Secret Middleware
function requireInternalSecret(req: Request, res: Response, next: NextFunction) {
  const secret = req.headers['x-internal-secret'];
  if (!secret || secret !== process.env.INTERNAL_CRON_SECRET) {
    return next(createError('Forbidden: Invalid internal secret', 403));
  }
  next();
}

router.use(requireInternalSecret);

router.post('/process-recurring-orders', processRecurringOrders);

export default router;
