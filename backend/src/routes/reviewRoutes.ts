import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { createReview } from '../controllers/reviewController';

const router = Router();

router.use(requireAuth);
router.post('/:productId', createReview);

export default router;
