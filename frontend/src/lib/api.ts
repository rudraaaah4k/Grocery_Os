const API_URL = import.meta.env.VITE_API_URL || '/api';

interface FetchOptions extends RequestInit {
  token?: string;
}

class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
  const { token, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...fetchOptions,
    headers,
    credentials: 'include', // for httpOnly refresh cookie
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new ApiError(data.error || 'Request failed', response.status, data.code);
  }

  return response.json();
}

// ──── Auth ────
export const authApi = {
  signup: (data: { name: string; email: string; password: string; phone?: string }) =>
    request('/auth/signup', { method: 'POST', body: JSON.stringify(data) }),

  login: (data: { email: string; password: string }) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),

  refresh: () =>
    request('/auth/refresh', { method: 'POST' }),

  logout: () =>
    request('/auth/logout', { method: 'POST' }),

  forgotPassword: (email: string) =>
    request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),

  resetPassword: (data: { token: string; password: string }) =>
    request('/auth/reset-password', { method: 'POST', body: JSON.stringify(data) }),

  getMe: (token: string) =>
    request('/auth/me', { token }),
};

// ──── Public ────
export const publicApi = {
  getStore: (slug?: string) =>
    request(`/store${slug ? `?store=${slug}` : ''}`),

  getCategories: (slug?: string) =>
    request(`/categories${slug ? `?store=${slug}` : ''}`),

  getProducts: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/products${query}`);
  },

  getProduct: (slug: string, storeSlug?: string) =>
    request(`/products/${slug}${storeSlug ? `?store=${storeSlug}` : ''}`),

  getTestimonials: (slug?: string) =>
    request(`/testimonials${slug ? `?store=${slug}` : ''}`),

  getAnnouncements: (slug?: string) =>
    request(`/announcements${slug ? `?store=${slug}` : ''}`),

  validateCoupon: (data: { code: string; subtotal: number; storeSlug?: string }, token?: string) => {
    const url = data.storeSlug ? `/coupons/validate?store=${data.storeSlug}` : '/coupons/validate';
    return request(url, { method: 'POST', body: JSON.stringify(data), token });
  },
};

// ──── Admin ────
export const adminApi = {
  // Dashboard & Reports
  getDashboard: (token: string) =>
    request('/admin/dashboard', { token }),
  getRevenueReport: (token: string, days?: number) =>
    request(`/admin/reports/revenue${days ? `?days=${days}` : ''}`, { token }),
  getTopProductsReport: (token: string) =>
    request('/admin/reports/top-products', { token }),
  getCustomerAnalytics: (token: string) =>
    request('/admin/reports/customer-analytics', { token }),
  getTopCustomers: (token: string) =>
    request('/admin/reports/top-customers', { token }),
  getCohortRetention: (token: string) =>
    request('/admin/reports/cohort-retention', { token }),
  exportOrdersCsv: async (token: string) => {
    const res = await fetch(`${API_URL}/admin/reports/export-orders`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to export orders');
    return res.blob();
  },

  // Products
  listProducts: (token: string, params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/admin/products${query}`, { token });
  },
  getProduct: (token: string, id: string) =>
    request(`/admin/products/${id}`, { token }),
  createProduct: (token: string, data: Record<string, unknown>) =>
    request('/admin/products', { method: 'POST', body: JSON.stringify(data), token }),
  updateProduct: (token: string, id: string, data: Record<string, unknown>) =>
    request(`/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(data), token }),
  deleteProduct: (token: string, id: string) =>
    request(`/admin/products/${id}`, { method: 'DELETE', token }),

  // Categories
  listCategories: (token: string, params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/admin/categories${query}`, { token });
  },
  createCategory: (token: string, data: Record<string, unknown>) =>
    request('/admin/categories', { method: 'POST', body: JSON.stringify(data), token }),
  updateCategory: (token: string, id: string, data: Record<string, unknown>) =>
    request(`/admin/categories/${id}`, { method: 'PUT', body: JSON.stringify(data), token }),
  deleteCategory: (token: string, id: string) =>
    request(`/admin/categories/${id}`, { method: 'DELETE', token }),

  // Inventory
  listInventory: (token: string, params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/admin/inventory${query}`, { token });
  },
  adjustStock: (token: string, productId: string, data: Record<string, unknown>) =>
    request(`/admin/inventory/${productId}/adjust`, { method: 'POST', body: JSON.stringify(data), token }),
  getStockMovements: (token: string, productId: string, params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/admin/inventory/${productId}/movements${query}`, { token });
  },

  // Orders
  listOrders: (token: string, params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/admin/orders${query}`, { token });
  },
  getOrder: (token: string, id: string) =>
    request(`/admin/orders/${id}`, { token }),
  updateOrderStatus: (token: string, id: string, data: { status: string; internalNote?: string }) =>
    request(`/admin/orders/${id}/status`, { method: 'PUT', body: JSON.stringify(data), token }),

  // Customers
  listCustomers: (token: string, params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/admin/customers${query}`, { token });
  },
  getCustomer: (token: string, id: string) =>
    request(`/admin/customers/${id}`, { token }),
  updateCustomerStatus: (token: string, id: string, data: { isActive: boolean }) =>
    request(`/admin/customers/${id}/status`, { method: 'PUT', body: JSON.stringify(data), token }),

  // Coupons
  listCoupons: (token: string, params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/admin/coupons${query}`, { token });
  },
  createCoupon: (token: string, data: Record<string, unknown>) =>
    request('/admin/coupons', { method: 'POST', body: JSON.stringify(data), token }),
  updateCoupon: (token: string, id: string, data: Record<string, unknown>) =>
    request(`/admin/coupons/${id}`, { method: 'PUT', body: JSON.stringify(data), token }),
  deleteCoupon: (token: string, id: string) =>
    request(`/admin/coupons/${id}`, { method: 'DELETE', token }),

  // Settings
  getSettings: (token: string) =>
    request('/admin/settings', { token }),
  updateProfile: (token: string, data: Record<string, unknown>) =>
    request('/admin/settings/profile', { method: 'PUT', body: JSON.stringify(data), token }),
  updatePreferences: (token: string, data: Record<string, unknown>) =>
    request('/admin/settings/preferences', { method: 'PUT', body: JSON.stringify(data), token }),
  updateHours: (token: string, data: { timings: Array<{ dayOfWeek: number; openTime: string; closeTime: string; isClosed: boolean }> }) =>
    request('/admin/settings/hours', { method: 'PUT', body: JSON.stringify(data), token }),

  // Team
  getTeam: (token: string) =>
    request('/admin/team', { token }),
  inviteTeamMember: (token: string, data: Record<string, unknown>) =>
    request('/admin/team/invite', { method: 'POST', body: JSON.stringify(data), token }),
  updateTeamMember: (token: string, id: string, data: any) =>
    request(`/admin/team/${id}`, { method: 'PUT', body: JSON.stringify(data), token }),

  // Uploads
  uploadImage: async (token: string, file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetch(`${API_URL}/admin/upload/image`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({}));
      throw new Error(error.error || 'Upload failed');
    }
    return res.json();
  },

  // Announcements
  listAnnouncements: (token: string) => request('/admin/announcements', { token }),
  createAnnouncement: (token: string, data: any) =>
    request('/admin/announcements', { method: 'POST', body: JSON.stringify(data), token }),
  updateAnnouncement: (token: string, id: string, data: any) =>
    request(`/admin/announcements/${id}`, { method: 'PUT', body: JSON.stringify(data), token }),
  deleteAnnouncement: (token: string, id: string) =>
    request(`/admin/announcements/${id}`, { method: 'DELETE', token }),

  // Testimonials
  listTestimonials: (token: string) => request('/admin/testimonials', { token }),
  createTestimonial: (token: string, data: any) =>
    request('/admin/testimonials', { method: 'POST', body: JSON.stringify(data), token }),
  updateTestimonial: (token: string, id: string, data: any) =>
    request(`/admin/testimonials/${id}`, { method: 'PUT', body: JSON.stringify(data), token }),
  deleteTestimonial: (token: string, id: string) =>
    request(`/admin/testimonials/${id}`, { method: 'DELETE', token }),

  // Products CSV
  exportProductsCsv: async (token: string) => {
    const res = await fetch(`${API_URL}/admin/products/export`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to export products');
    return res.blob();
  },
  importProductsCsv: async (token: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_URL}/admin/products/import`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({}));
      throw new Error(error.error || 'Import failed');
    }
    return res.json();
  },

  // Billing
  getSubscriptionStatus: (token: string) =>
    request('/admin/billing/subscription', { token }),
  createSubscription: (token: string) =>
    request('/admin/billing/subscription/create', { method: 'POST', token }),
  cancelSubscription: (token: string) =>
    request('/admin/billing/subscription/cancel', { method: 'POST', token }),
};

// ──── Customer Orders ────
export const orderApi = {
  checkout: (token: string, data: any) => {
    const url = data.storeSlug ? `/orders/checkout?store=${data.storeSlug}` : '/orders/checkout';
    return request(url, { method: 'POST', body: JSON.stringify(data), token });
  },

  verifyPayment: (token: string, data: Record<string, unknown>) =>
    request('/orders/verify-payment', { method: 'POST', body: JSON.stringify(data), token }),

  getMyOrders: (token: string, params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/orders/mine${query}`, { token });
  },

  getMyOrder: (token: string, id: string) =>
    request(`/orders/mine/${id}`, { token }),

  cancelMyOrder: (token: string, id: string) =>
    request(`/orders/mine/${id}/cancel`, { method: 'POST', token }),

  reorder: (token: string, orderId: string) =>
    request(`/orders/reorder/${orderId}`, { method: 'POST', token }),
};

// ──── Reviews ────
export const reviewApi = {
  createReview: (token: string, productId: string, data: { rating: number; comment?: string }) =>
    request(`/reviews/${productId}`, { method: 'POST', body: JSON.stringify(data), token }),
};

// ──── Addresses ────
export const addressApi = {
  getAddresses: (token: string) =>
    request('/users/me/addresses', { token }),
  addAddress: (token: string, data: Record<string, unknown>) =>
    request('/users/me/addresses', { method: 'POST', body: JSON.stringify(data), token }),
  setDefaultAddress: (token: string, id: string) =>
    request(`/users/me/addresses/${id}/default`, { method: 'PUT', token }),
  deleteAddress: (token: string, id: string) =>
    request(`/users/me/addresses/${id}`, { method: 'DELETE', token }),
};

// ──── Wishlist ────
export const wishlistApi = {
  getWishlist: (token: string) =>
    request('/wishlist', { token }),
  addToWishlist: (token: string, productId: string) =>
    request(`/wishlist/${productId}`, { method: 'POST', token }),
  removeFromWishlist: (token: string, productId: string) =>
    request(`/wishlist/${productId}`, { method: 'DELETE', token }),
};

// ──── Subscriptions (Recurring Orders) ────
export const subscriptionApi = {
  getSubscriptions: (token: string) =>
    request('/subscriptions', { token }),
  createSubscription: (token: string, data: Record<string, unknown>) =>
    request('/subscriptions', { method: 'POST', body: JSON.stringify(data), token }),
  updateSubscription: (token: string, id: string, data: Record<string, unknown>) =>
    request(`/subscriptions/${id}`, { method: 'PATCH', body: JSON.stringify(data), token }),
  deleteSubscription: (token: string, id: string) =>
    request(`/subscriptions/${id}`, { method: 'DELETE', token }),
};

export { ApiError };
export default request;
