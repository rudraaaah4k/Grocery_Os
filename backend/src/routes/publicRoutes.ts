import { Router } from 'express';
import {
  getStoreInfo,
  getCategories,
  getProducts,
  getProductBySlug,
  getTestimonials,
  getAnnouncements,
  getDashboardStats,
} from '../controllers/publicController';
import { validateCoupon } from '../controllers/checkoutController';
import { optionalAuth } from '../middleware/auth';

const router = Router();

router.get('/store', getStoreInfo);
router.get('/categories', getCategories);
router.get('/products', getProducts);
router.get('/products/:slug', getProductBySlug);
router.get('/testimonials', getTestimonials);
router.get('/announcements', getAnnouncements);
router.get('/dashboard-stats', getDashboardStats);
router.post('/coupons/validate', optionalAuth, validateCoupon);

export default router;
