// ──── Enums ────
export type Role = 'ADMIN' | 'STAFF' | 'CUSTOMER';
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PACKING' | 'READY_FOR_PICKUP' | 'COMPLETED' | 'CANCELLED';
export type OrderType = 'PICKUP' | 'DELIVERY';
export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED' | 'FAILED';
export type CouponType = 'PERCENTAGE' | 'FLAT';
export type StockMovementType = 'RESTOCK' | 'SALE' | 'ADJUSTMENT' | 'DAMAGED' | 'EXPIRED' | 'RETURN';

// ──── Models ────
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  avatarUrl?: string;
  permissions: string[];
  emailVerified?: string;
  twoFactorEnabled?: boolean;
  createdAt?: string;
}

export interface Store {
  id: string;
  name: string;
  slug: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  email?: string;
  phone?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country: string;
  currency: string;
  timezone: string;
  isPickupEnabled: boolean;
  isDeliveryEnabled: boolean;
  settings?: StoreSettings;
  timings?: StoreTiming[];
}

export interface StoreSettings {
  id: string;
  taxPercent: number;
  lowStockThreshold: number;
  expiryAlertDays: number;
  allowGuestCheckout: boolean;
  maintenanceMode: boolean;
  theme: string;
  socialLinks?: Record<string, string>;
  metaTitle?: string;
  metaDescription?: string;
}

export interface StoreTiming {
  id: string;
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isClosed: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  isFeatured: boolean;
  isActive?: boolean;
  sortOrder: number;
  parentId?: string;
  parent?: Pick<Category, 'id' | 'name'>;
  _count?: { products: number; children?: number };
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string;
  sku?: string;
  barcode?: string;
  unit: string;
  price: number;
  compareAtPrice?: number;
  costPrice?: number;
  imageUrl?: string;
  images: string[];
  isFeatured: boolean;
  isActive: boolean;
  tags: string[];
  categoryId?: string;
  category?: Pick<Category, 'id' | 'name' | 'slug'>;
  variants?: ProductVariant[];
  reviews?: Review[];
  _count?: { reviews: number; orderItems?: number };
  createdAt: string;
}

export interface ProductVariant {
  id: string;
  productId: string;
  name: string;
  sku?: string;
  price: number;
  compareAtPrice?: number;
  costPrice?: number;
  isActive: boolean;
  inventory?: InventorySummary;
  createdAt?: string;
  updatedAt?: string;
}

export interface InventorySummary {
  quantityInStock: number;
  reorderLevel?: number;
  expiryDate?: string;
}

export interface InventoryItem {
  id: string;
  variantId: string;
  quantityInStock: number;
  reservedQuantity: number;
  reorderLevel: number;
  batchNumber?: string;
  expiryDate?: string;
  location?: string;
  updatedAt: string;
  variant: {
    id: string;
    name: string;
    sku?: string;
    price: number;
    product: {
      id: string;
      name: string;
      slug: string;
      unit: string;
      imageUrl?: string;
      isActive: boolean;
      category?: Pick<Category, 'id' | 'name'>;
    };
  };
}

export interface StockMovement {
  id: string;
  productId: string;
  type: StockMovementType;
  quantity: number;
  reason?: string;
  reference?: string;
  actor?: Pick<User, 'id' | 'name' | 'email'>;
  createdAt: string;
}

export interface Review {
  id: string;
  rating: number;
  comment?: string;
  isPublished: boolean;
  createdAt: string;
  user: Pick<User, 'id' | 'name' | 'avatarUrl'>;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  type: OrderType;
  paymentStatus: PaymentStatus;
  paymentMethod?: string;
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  grandTotal: number;
  customerNote?: string;
  internalNote?: string;
  items: OrderItem[];
  user?: Pick<User, 'id' | 'name' | 'email'> & { phone?: string };
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  coupon?: Pick<Coupon, 'code' | 'type' | 'value'>;
  addressId?: string;
  address?: Address;
  store?: Pick<Store, 'id' | 'name' | 'slug'>;
  _count?: { items: number };
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  product?: { id: string; slug: string; imageUrl?: string };
}

export interface Coupon {
  id: string;
  code: string;
  description?: string;
  type: CouponType;
  value: number;
  minOrderValue?: number;
  maxDiscount?: number;
  usageLimit?: number;
  usageCount: number;
  perUserLimit?: number;
  isActive: boolean;
  startsAt?: string;
  expiresAt?: string;
  _count?: { orders: number };
  createdAt?: string;
}

export interface Testimonial {
  id: string;
  customerName: string;
  customerRole?: string;
  avatarUrl?: string;
  rating: number;
  message: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  audience: string;
  isActive: boolean;
}

export interface Address {
  id: string;
  label: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  isActive: boolean;
  createdAt: string;
  orderCount: number;
  totalSpend: number;
}

export interface CustomerDetail {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  isActive: boolean;
  createdAt: string;
  addresses: Address[];
  orders: Order[];
}

// ──── Cart ────
export interface CartItem {
  product: Product;
  variant: ProductVariant;
  quantity: number;
}

// ──── API Response shapes ────
export interface AuthResponse {
  user: User;
  accessToken: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: Pagination;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface DashboardStats {
  totalProducts: number;
  totalOrders: number;
  totalCustomers: number;
  pendingOrders: number;
  totalRevenue: number;
}

export interface RecentActivity {
  id: string;
  title: string;
  description: string;
  date: string;
  actor: string;
}

export interface ChartData {
  date: string;
  revenue: number;
}

export interface TopProductData {
  productId: string;
  name: string;
  quantitySold: number;
  revenue: number;
}

export interface CouponValidationResult {
  valid: boolean;
  coupon: {
    code: string;
    type: CouponType;
    value: number;
    description?: string;
  };
  discount: number;
}

export interface WishlistItem {
  id: string;
  productId: string;
  product: Product;
  createdAt: string;
}

export interface ReorderResponse {
  validItems: Array<{ product: Product; quantity: number }>;
  skippedItems: string[];
}

export interface CustomerAnalyticsData {
  segments: { name: string; value: number }[];
  ltv: number;
}

export interface TopCustomerData {
  id: string;
  name: string;
  email: string;
  orderCount: number;
  totalSpend: number;
}

export * from './StoreSubscription';
