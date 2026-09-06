import { Router } from 'express';
import { requireAuth, requireRole, requirePermission } from '../middleware/auth';
import * as dashboardController from '../controllers/admin/dashboardController';
import { listProducts, getProduct, createProduct, updateProduct, deleteProduct, exportCsv, importCsv } from '../controllers/admin/productController';
import { listCategories, createCategory, updateCategory, deleteCategory } from '../controllers/admin/categoryController';
import { listInventory, adjustStock, getStockMovements } from '../controllers/admin/inventoryController';
import { listOrders, getOrder, updateOrderStatus } from '../controllers/admin/orderController';
import { 
  getRevenueReport, 
  getTopProductsReport, 
  exportOrdersCsv, 
  getCustomerAnalytics, 
  getTopCustomers, 
  getCohortRetention 
} from '../controllers/admin/reportController';
import { listCustomers, getCustomer, updateCustomerStatus } from '../controllers/admin/customerController';
import { listCoupons, createCoupon, updateCoupon, deleteCoupon } from '../controllers/admin/couponController';
import { getSettings, updateProfile, updatePreferences, updateHours } from '../controllers/admin/settingsController';
import * as teamController from '../controllers/admin/teamController';
import { uploadImageEndpoint } from '../controllers/admin/uploadController';
import { uploadImage, uploadCsv } from '../middleware/upload';
import * as announcementController from '../controllers/admin/announcementController';
import * as testimonialController from '../controllers/admin/testimonialController';
import * as subscriptionController from '../controllers/admin/subscriptionController';

const router = Router();

// All admin routes require auth + ADMIN or STAFF role
router.use(requireAuth, requireRole('ADMIN', 'STAFF'));

// Dashboard & Reports
router.get('/dashboard', requirePermission('REPORTS'), dashboardController.getDashboardStats);
router.get('/reports/revenue', requirePermission('REPORTS'), getRevenueReport);
router.get('/reports/top-products', requirePermission('REPORTS'), getTopProductsReport);
router.get('/reports/export-orders', requirePermission('REPORTS'), exportOrdersCsv);
router.get('/reports/customer-analytics', requirePermission('REPORTS'), getCustomerAnalytics);
router.get('/reports/top-customers', requirePermission('REPORTS'), getTopCustomers);
router.get('/reports/cohort-retention', requirePermission('REPORTS'), getCohortRetention);

// Products
router.get('/products', requirePermission('PRODUCTS'), listProducts);
router.get('/products/export', requirePermission('PRODUCTS'), exportCsv);
router.post('/products/import', requirePermission('PRODUCTS'), uploadCsv.single('file'), importCsv);
router.get('/products/:id', requirePermission('PRODUCTS'), getProduct);
router.post('/products', requirePermission('PRODUCTS'), createProduct);
router.put('/products/:id', requirePermission('PRODUCTS'), updateProduct);
router.delete('/products/:id', requirePermission('PRODUCTS'), deleteProduct);

// Categories
router.get('/categories', requirePermission('PRODUCTS'), listCategories);
router.post('/categories', requirePermission('PRODUCTS'), createCategory);
router.put('/categories/:id', requirePermission('PRODUCTS'), updateCategory);
router.delete('/categories/:id', requirePermission('PRODUCTS'), deleteCategory);

// Inventory
router.get('/inventory', requirePermission('INVENTORY'), listInventory);
router.post('/inventory/:productId/adjust', requirePermission('INVENTORY'), adjustStock);
router.get('/inventory/:productId/movements', requirePermission('INVENTORY'), getStockMovements);

// Orders
router.get('/orders', requirePermission('ORDERS'), listOrders);
router.get('/orders/:id', requirePermission('ORDERS'), getOrder);
router.put('/orders/:id/status', requirePermission('ORDERS'), updateOrderStatus);

// Customers
router.get('/customers', requirePermission('CUSTOMERS'), listCustomers);
router.get('/customers/:id', requirePermission('CUSTOMERS'), getCustomer);
router.put('/customers/:id/status', requirePermission('CUSTOMERS'), updateCustomerStatus);

// Coupons
router.get('/coupons', requirePermission('COUPONS'), listCoupons);
router.post('/coupons', requirePermission('COUPONS'), createCoupon);
router.put('/coupons/:id', requirePermission('COUPONS'), updateCoupon);
router.delete('/coupons/:id', requirePermission('COUPONS'), deleteCoupon);

// Settings
router.get('/settings', requirePermission('SETTINGS'), getSettings);
router.put('/settings/profile', requirePermission('SETTINGS'), updateProfile);
router.put('/settings/preferences', requirePermission('SETTINGS'), updatePreferences);
router.put('/settings/hours', requirePermission('SETTINGS'), updateHours);

// Announcements (MARKETING)
router.get('/announcements', requirePermission('MARKETING'), announcementController.listAnnouncements);
router.post('/announcements', requirePermission('MARKETING'), announcementController.createAnnouncement);
router.put('/announcements/:id', requirePermission('MARKETING'), announcementController.updateAnnouncement);
router.delete('/announcements/:id', requirePermission('MARKETING'), announcementController.deleteAnnouncement);

// Testimonials (MARKETING)
router.get('/testimonials', requirePermission('MARKETING'), testimonialController.listTestimonials);
router.post('/testimonials', requirePermission('MARKETING'), testimonialController.createTestimonial);
router.put('/testimonials/:id', requirePermission('MARKETING'), testimonialController.updateTestimonial);
router.delete('/testimonials/:id', requirePermission('MARKETING'), testimonialController.deleteTestimonial);

// Team (ADMIN only)
router.get('/team', requireRole('ADMIN'), teamController.listTeam);
router.post('/team/invite', requireRole('ADMIN'), teamController.inviteTeamMember);
router.put('/team/:id', requireRole('ADMIN'), teamController.updateTeamMember);

// Billing (ADMIN only)
router.get('/billing/subscription', requireRole('ADMIN'), subscriptionController.getSubscriptionStatus);
router.post('/billing/subscription/create', requireRole('ADMIN'), subscriptionController.createSubscription);
router.post('/billing/subscription/cancel', requireRole('ADMIN'), subscriptionController.cancelSubscription);

// Uploads (Any authenticated admin/staff can upload)
router.post('/upload/image', uploadImage.single('image'), uploadImageEndpoint);

export default router;
