import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { adminApi } from '../../lib/api';
import { StoreSubscription } from '../../types';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Package, ShoppingCart, Archive, Users, BarChart3, Ticket,
  Settings, Menu, X, LogOut, Bell, ChevronDown, Sun, Moon, Store, Megaphone, MessageSquareQuote, Shield, CreditCard, AlertCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const sidebarLinks = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { label: 'Products', href: '/admin/products', icon: Package, permission: 'PRODUCTS' },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingCart, permission: 'ORDERS' },
  { label: 'Inventory', href: '/admin/inventory', icon: Archive, permission: 'INVENTORY' },
  { label: 'Customers', href: '/admin/customers', icon: Users, permission: 'CUSTOMERS' },
  { label: 'Coupons', href: '/admin/coupons', icon: Ticket, permission: 'COUPONS' },
  { label: 'Reports', href: '/admin/reports', icon: BarChart3, permission: 'REPORTS' },
  { label: 'Team', href: '/admin/team', icon: Shield, role: 'ADMIN' },
  { label: 'Announcements', href: '/admin/announcements', icon: Megaphone, permission: 'MARKETING' },
  { label: 'Testimonials', href: '/admin/testimonials', icon: MessageSquareQuote, permission: 'MARKETING' },
  { label: 'Settings', href: '/admin/settings', icon: Settings, permission: 'SETTINGS' },
  { label: 'Billing', href: '/admin/billing', icon: CreditCard, role: 'ADMIN' },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [subscription, setSubscription] = useState<StoreSubscription | null>(null);

  React.useEffect(() => {
    if (user?.role === 'ADMIN') {
      const token = localStorage.getItem('token');
      if (token) {
        adminApi.getSubscriptionStatus(token)
          .then((res: any) => setSubscription(res.data))
          .catch(console.error);
      }
    }
  }, [user]);

  const isActive = (href: string) => {
    if (href === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(href);
  };

  const hasAccess = (link: any) => {
    if (link.role && link.role !== user?.role) return false;
    if (user?.role === 'ADMIN') return true;
    if (link.permission) {
      if (!user?.permissions || user.permissions.length === 0) return true;
      return user.permissions.includes(link.permission);
    }
    return true;
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-surface border-r border-border fixed inset-y-0 left-0 z-30">
        {/* Logo */}
        <div className="h-16 flex items-center gap-2 px-6 border-b border-border">
          <div className="w-8 h-8 rounded-lg bg-primary-500 flex items-center justify-center text-white font-display font-bold text-sm">
            F
          </div>
          <div>
            <span className="font-display text-lg font-bold text-foreground">
              Fresh<span className="text-primary-500">Mart</span>
            </span>
            <p className="text-[10px] text-muted-foreground -mt-1">Admin Panel</p>
          </div>
        </div>

        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto custom-scrollbar py-4 px-3 space-y-0.5">
          {sidebarLinks.filter(hasAccess).map(link => (
            <Link
              key={link.href}
              to={link.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive(link.href)
                  ? 'bg-primary-500 text-white shadow-md shadow-primary-500/20'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              <link.icon className="w-5 h-5 shrink-0" />
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Bottom section */}
        <div className="p-3 border-t border-border space-y-1">
          <Link
            to="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
          >
            <Store className="w-5 h-5" />
            View Storefront
          </Link>
          <button
            onClick={() => { logout(); navigate('/'); }}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/10 transition-all w-full"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {subscription && subscription.status !== 'active' && subscription.status !== 'pending' && user?.role === 'ADMIN' && (
          <div className="bg-red-50 dark:bg-red-900/30 p-4 border-b border-red-200 dark:border-red-800">
            <div className="flex items-center justify-between max-w-7xl mx-auto">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                <p className="text-sm font-medium text-red-800 dark:text-red-200">
                  Your platform subscription is {subscription.status}. Some features and order fulfillment may be restricted.
                </p>
              </div>
              <Link to="/admin/billing" className="text-sm font-bold text-red-700 dark:text-red-300 hover:underline">
                Update Billing →
              </Link>
            </div>
          </div>
        )}

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25 }}
              className="fixed inset-y-0 left-0 w-64 bg-surface border-r border-border z-50 lg:hidden flex flex-col"
            >
              <div className="h-16 flex items-center justify-between px-6 border-b border-border">
                <span className="font-display text-lg font-bold text-foreground">
                  Fresh<span className="text-primary-500">Mart</span>
                </span>
                <button onClick={() => setSidebarOpen(false)} className="p-1.5 rounded-lg hover:bg-muted">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
                {sidebarLinks.filter(hasAccess).map(link => (
                  <Link
                    key={link.href}
                    to={link.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive(link.href)
                        ? 'bg-primary-500 text-white shadow-md shadow-primary-500/20'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    }`}
                  >
                    <link.icon className="w-5 h-5 shrink-0" />
                    {link.label}
                  </Link>
                ))}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        {/* Header */}
        <header className="h-16 bg-surface/80 backdrop-blur-xl border-b border-border flex items-center justify-between px-4 lg:px-8 sticky top-0 z-20">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl hover:bg-muted transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="font-display text-lg font-semibold text-foreground hidden sm:block">
              {sidebarLinks.find(l => isActive(l.href))?.label || 'Dashboard'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl hover:bg-muted transition-colors text-muted-foreground"
              aria-label="Toggle theme"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button className="p-2.5 rounded-xl hover:bg-muted transition-colors text-muted-foreground relative">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full" />
            </button>
            <div className="flex items-center gap-2 pl-3 ml-1 border-l border-border">
              <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center text-white text-sm font-bold">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-medium text-foreground leading-tight">{user?.name?.split(' ')[0]}</p>
                <p className="text-[11px] text-muted-foreground">{user?.role}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
