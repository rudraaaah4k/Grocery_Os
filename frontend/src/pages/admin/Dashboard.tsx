import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Package, ShoppingCart, Users, IndianRupee, AlertTriangle, TrendingUp, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../lib/api';
import { DashboardStatSkeleton } from '../../components/ui/Skeleton';
import { Badge } from '../../components/ui/Badge';
import TopProducts from './components/TopProducts';

const RevenueChart = React.lazy(() => import('./components/RevenueChart'));
const CustomerAnalytics = React.lazy(() => import('./components/CustomerAnalytics'));
const TopCustomers = React.lazy(() => import('./components/TopCustomers'));

interface DashboardData {
  stats: {
    totalProducts: number;
    totalOrders: number;
    totalCustomers: number;
    pendingOrders: number;
    totalRevenue: number;
  };
  recentOrders: any[];
  lowStockProducts: any[];
  recentActivity: any[];
}

export default function Dashboard() {
  const { accessToken } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!accessToken) return;
    adminApi.getDashboard(accessToken)
      .then((d: any) => setData(d))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, [accessToken]);

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);

  const statCards = data ? [
    { label: 'Total Revenue', value: formatPrice(Number(data.stats.totalRevenue)), icon: IndianRupee, color: 'bg-emerald-500', trend: '+12.5%' },
    { label: 'Total Orders', value: data.stats.totalOrders.toString(), icon: ShoppingCart, color: 'bg-blue-500', trend: '+8.2%' },
    { label: 'Products', value: data.stats.totalProducts.toString(), icon: Package, color: 'bg-purple-500' },
    { label: 'Customers', value: data.stats.totalCustomers.toString(), icon: Users, color: 'bg-amber-500', trend: '+3.1%' },
  ] : [];

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
          Dashboard
        </h1>
        <p className="text-muted-foreground mt-1">
          Here's what's happening with your store today
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => <DashboardStatSkeleton key={i} />)
          : statCards.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="rounded-2xl bg-surface border border-border p-5 hover:shadow-lg hover:shadow-primary-500/5 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="font-mono text-2xl font-bold text-foreground mt-1">{stat.value}</p>
                    {stat.trend && (
                      <div className="flex items-center gap-1 mt-2">
                        <TrendingUp className="w-3 h-3 text-emerald-500" />
                        <span className="text-xs text-emerald-500 font-medium">{stat.trend}</span>
                      </div>
                    )}
                  </div>
                  <div className={`w-11 h-11 rounded-2xl ${stat.color} flex items-center justify-center text-white`}>
                    <stat.icon className="w-5 h-5" />
                  </div>
                </div>
              </motion.div>
            ))}
      </div>

      {/* Pending orders alert */}
      {data && data.stats.pendingOrders > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-4 flex items-center gap-4"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
          </div>
          <div>
            <p className="font-medium text-foreground">{data.stats.pendingOrders} orders awaiting action</p>
            <p className="text-sm text-muted-foreground">Orders in Pending or Confirmed status need attention</p>
          </div>
        </motion.div>
      )}

      {/* Revenue Chart & Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-surface border border-border overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h3 className="font-display font-semibold text-foreground flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary-500" />
              Revenue (30 Days)
            </h3>
          </div>
          <div className="p-5 flex-grow">
            <React.Suspense fallback={
              <div className="h-[300px] flex items-center justify-center">
                <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
              </div>
            }>
              {accessToken && <RevenueChart token={accessToken} />}
            </React.Suspense>
          </div>
        </div>

        <div className="rounded-2xl bg-surface border border-border overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h3 className="font-display font-semibold text-foreground flex items-center gap-2">
              <Package className="w-4 h-4 text-amber-500" />
              Top Products
            </h3>
          </div>
          <div className="flex-grow">
            {accessToken && <TopProducts token={accessToken} />}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-2 rounded-2xl bg-surface border border-border overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h3 className="font-display font-semibold text-foreground">Recent Orders</h3>
            <Badge variant="primary">{data?.recentOrders?.length || 0}</Badge>
          </div>
          <div className="divide-y divide-border">
            {isLoading ? (
              <div className="p-5 space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="space-y-1.5">
                      <div className="skeleton h-4 w-24 rounded" />
                      <div className="skeleton h-3 w-32 rounded" />
                    </div>
                    <div className="skeleton h-6 w-16 rounded-full" />
                  </div>
                ))}
              </div>
            ) : data?.recentOrders?.length ? (
              data.recentOrders.slice(0, 5).map((order: any) => (
                <div key={order.id} className="px-5 py-3 flex items-center justify-between hover:bg-muted/50 transition-colors">
                  <div>
                    <p className="text-sm font-mono font-medium text-foreground">{order.orderNumber}</p>
                    <p className="text-xs text-muted-foreground">
                      {order.user?.name || 'Guest'} · {formatPrice(Number(order.grandTotal))}
                    </p>
                  </div>
                  <Badge variant={
                    order.status === 'COMPLETED' ? 'success' :
                    order.status === 'CANCELLED' ? 'destructive' :
                    order.status === 'PENDING' ? 'warning' : 'primary'
                  }>
                    {order.status}
                  </Badge>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-sm text-muted-foreground">
                <Clock className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                No orders yet
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="rounded-2xl bg-surface border border-border overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h3 className="font-display font-semibold text-foreground flex items-center gap-2">
              <Clock className="w-4 h-4 text-purple-500" />
              Recent Activity
            </h3>
          </div>
          <div className="divide-y divide-border flex-grow overflow-auto">
            {isLoading ? (
              <div className="p-5 space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="space-y-1.5">
                      <div className="skeleton h-4 w-32 rounded" />
                      <div className="skeleton h-3 w-48 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : data?.recentActivity?.length ? (
              data.recentActivity.map((act: any) => (
                <div key={act.id} className="px-5 py-3 hover:bg-muted/50 transition-colors">
                  <p className="text-sm font-medium text-foreground">{act.title}</p>
                  <p className="text-sm text-foreground/70 mt-0.5">{act.description}</p>
                  <div className="flex items-center gap-2 mt-1.5 text-xs text-muted-foreground">
                    <span className="font-medium">{act.actor}</span>
                    <span>·</span>
                    <span>{new Date(act.date).toLocaleString()}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-sm text-muted-foreground">
                <Clock className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                No recent activity
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Customer Analytics & Top Customers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Customer Analytics */}
        <div className="rounded-2xl bg-surface border border-border overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h3 className="font-display font-semibold text-foreground flex items-center gap-2">
              <Users className="w-4 h-4 text-primary-500" />
              Customer Retention
            </h3>
          </div>
          <div className="p-5 flex-grow">
            <React.Suspense fallback={<div className="h-[250px]" />}>
              {accessToken && <CustomerAnalytics token={accessToken} />}
            </React.Suspense>
          </div>
        </div>

        {/* Top Customers */}
        <div className="lg:col-span-2 rounded-2xl bg-surface border border-border overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h3 className="font-display font-semibold text-foreground flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-500" />
              Top Customers
            </h3>
          </div>
          <div className="flex-grow overflow-auto">
            <React.Suspense fallback={<div className="h-[250px]" />}>
              {accessToken && <TopCustomers token={accessToken} />}
            </React.Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
