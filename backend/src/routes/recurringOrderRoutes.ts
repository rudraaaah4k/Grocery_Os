import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import {
  getMySubscriptions,
  createSubscription,
  updateSubscription,
  deleteSubscription,
} from '../controllers/recurringOrderController';

const router = Router();

router.use(requireAuth);

router.get('/', getMySubscriptions);
router.post('/', createSubscription);
router.patch('/:id', updateSubscription);
router.delete('/:id', deleteSubscription);

export default router;
