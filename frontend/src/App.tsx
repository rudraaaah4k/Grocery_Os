import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { StoreProvider } from './context/StoreContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';

// Pages
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import ProductPage from './pages/ProductPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderConfirmation from './pages/OrderConfirmation';
import AccountPage from './pages/AccountPage';
import SubscriptionsPage from './pages/SubscriptionsPage';

// Admin
import AdminLayout from './components/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import ReportsPage from './pages/admin/ReportsPage';
import ProductsPage from './pages/admin/ProductsPage';
import OrdersPage from './pages/admin/OrdersPage';
import InventoryPage from './pages/admin/InventoryPage';
import CustomersPage from './pages/admin/CustomersPage';
import CouponsPage from './pages/admin/CouponsPage';
import SettingsPage from './pages/admin/SettingsPage';
import WishlistPage from './pages/WishlistPage';
import TeamPage from './pages/admin/TeamPage';
import AnnouncementsPage from './pages/admin/AnnouncementsPage';
import TestimonialsPage from './pages/admin/TestimonialsPage';
import BillingPage from './pages/admin/BillingPage';
import RequirePermission from './components/auth/RequirePermission';

// Protected route wrapper
function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles && user && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Customer */}
      <Route path="/products/:slug" element={<ProductPage />} />
      <Route path="/cart" element={<CartPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/order-confirmation/:id" element={<OrderConfirmation />} />
      <Route
        path="/account"
        element={
          <ProtectedRoute>
            <AccountPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/wishlist"
        element={
          <ProtectedRoute>
            <WishlistPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/subscriptions"
        element={
          <ProtectedRoute>
            <SubscriptionsPage />
          </ProtectedRoute>
        }
      />
      {/* Admin */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute roles={['ADMIN', 'STAFF']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="products" element={<RequirePermission permission="PRODUCTS"><ProductsPage /></RequirePermission>} />
        <Route path="orders" element={<RequirePermission permission="ORDERS"><OrdersPage /></RequirePermission>} />
        <Route path="inventory" element={<RequirePermission permission="INVENTORY"><InventoryPage /></RequirePermission>} />
        <Route path="customers" element={<RequirePermission permission="CUSTOMERS"><CustomersPage /></RequirePermission>} />
        <Route path="coupons" element={<RequirePermission permission="COUPONS"><CouponsPage /></RequirePermission>} />
        <Route path="team" element={<TeamPage />} />
        <Route path="billing" element={<BillingPage />} />
        <Route path="settings" element={<RequirePermission permission="SETTINGS"><SettingsPage /></RequirePermission>} />
        <Route path="reports" element={<RequirePermission permission="REPORTS"><ReportsPage /></RequirePermission>} />
        <Route path="announcements" element={<RequirePermission permission="MARKETING"><AnnouncementsPage /></RequirePermission>} />
        <Route path="testimonials" element={<RequirePermission permission="MARKETING"><TestimonialsPage /></RequirePermission>} />
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <StoreProvider>
          <AuthProvider>
            <CartProvider>
              <WishlistProvider>
                <AppRoutes />
                <Toaster
                  position="top-right"
                  richColors
                  closeButton
                  toastOptions={{
                    className: 'font-body',
                  }}
                />
              </WishlistProvider>
            </CartProvider>
          </AuthProvider>
        </StoreProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
