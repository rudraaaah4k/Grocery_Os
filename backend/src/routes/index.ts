import { Router } from 'express';
import authRoutes from './authRoutes';
import publicRoutes from './publicRoutes';
import adminRoutes from './adminRoutes';
import orderRoutes from './orderRoutes';
import reviewRoutes from './reviewRoutes';
import userRoutes from './userRoutes';
import wishlistRoutes from './wishlistRoutes';
import recurringOrderRoutes from './recurringOrderRoutes';
import internalRoutes from './internalRoutes';
import docsRoutes from './docsRoutes';
import webhookRoutes from './webhookRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/orders', orderRoutes);
router.use('/reviews', reviewRoutes);
router.use('/users', userRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/subscriptions', recurringOrderRoutes);
router.use('/internal', internalRoutes);
router.use('/docs', docsRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/', publicRoutes);

export default router;
