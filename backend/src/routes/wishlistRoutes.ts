import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { getWishlist, addToWishlist, removeFromWishlist } from '../controllers/wishlistController';

const router = Router();

// All wishlist routes require auth
router.use(requireAuth);

router.get('/', getWishlist);
router.post('/:productId', addToWishlist);
router.delete('/:productId', removeFromWishlist);

export default router;
