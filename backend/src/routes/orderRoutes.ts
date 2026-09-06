import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { checkout, getMyOrders, getMyOrder, cancelMyOrder, reorder } from '../controllers/checkoutController';
import { verifyPayment } from '../controllers/paymentController';

const router = Router();

// All order routes require auth
router.use(requireAuth);

router.post('/checkout', checkout);
router.post('/verify-payment', verifyPayment);
router.get('/mine', getMyOrders);
router.get('/mine/:id', getMyOrder);
router.post('/mine/:id/cancel', cancelMyOrder);
router.post('/reorder/:orderId', reorder);

export default router;
