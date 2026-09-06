import React, { useState, useEffect, useCallback } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { RefreshCw, Play, Pause, Trash2, Clock, MapPin, Package } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { subscriptionApi } from '../lib/api';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { toast } from 'sonner';

export default function SubscriptionsPage() {
  const { user, isAuthenticated, isLoading: authLoading, accessToken } = useAuth();
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSubscriptions = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const data: any = await subscriptionApi.getSubscriptions(accessToken);
      setSubscriptions(data.subscriptions || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to fetch subscriptions');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  const toggleStatus = async (id: string, currentStatus: boolean) => {
    try {
      await subscriptionApi.updateSubscription(accessToken!, id, { isActive: !currentStatus });
      toast.success(currentStatus ? 'Subscription paused' : 'Subscription resumed');
      fetchSubscriptions();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const deleteSub = async (id: string) => {
    if (!confirm('Are you sure you want to delete this subscription?')) return;
    try {
      await subscriptionApi.deleteSubscription(accessToken!, id);
      toast.success('Subscription deleted');
      fetchSubscriptions();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  if (authLoading) {
    return (
      <main className="min-h-screen bg-background pt-24 flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </main>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-muted/30 pt-24 pb-20">
        <div className="container-custom max-w-4xl">
          <div className="mb-8">
            <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-3">
              <RefreshCw className="w-8 h-8 text-primary-500" />
              My Subscriptions
            </h1>
            <p className="text-muted-foreground mt-2">
              Manage your recurring grocery orders.
            </p>
          </div>

          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="bg-surface border border-border rounded-xl p-5 animate-pulse">
                  <div className="h-5 bg-foreground/10 rounded w-1/4 mb-3" />
                  <div className="h-4 bg-foreground/10 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : subscriptions.length === 0 ? (
            <div className="bg-surface rounded-2xl border border-border p-12 text-center">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4 text-muted-foreground">
                <RefreshCw className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-medium text-foreground mb-2">No active subscriptions</h2>
              <p className="text-muted-foreground mb-6">
                You can set up recurring orders from any past order in your account.
              </p>
              <Link to="/account">
                <Button>View Order History</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              {subscriptions.map((sub) => (
                <div key={sub.id} className="bg-surface border border-border rounded-2xl p-6 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-display text-xl font-bold text-foreground">
                          {sub.label}
                        </h3>
                        <Badge variant={sub.isActive ? 'success' : 'warning'}>
                          {sub.isActive ? 'Active' : 'Paused'}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4" />
                          Every {sub.frequencyDays} days
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Package className="w-4 h-4" />
                          {sub.orderType}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button 
                        variant={sub.isActive ? "secondary" : "primary"}
                        size="sm" 
                        onClick={() => toggleStatus(sub.id, sub.isActive)}
                      >
                        {sub.isActive ? (
                          <><Pause className="w-4 h-4 mr-2" /> Pause</>
                        ) : (
                          <><Play className="w-4 h-4 mr-2" /> Resume</>
                        )}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => deleteSub(sub.id)} className="text-destructive hover:bg-destructive/10">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="bg-muted/50 rounded-xl p-4">
                    <h4 className="text-sm font-semibold mb-3">Items in this subscription</h4>
                    <div className="space-y-2">
                      {sub.items.map((item: any, i: number) => (
                        <div key={i} className="flex justify-between text-sm">
                          <span className="text-foreground/80">{item.productName}</span>
                          <span className="font-medium text-foreground">x{item.quantity}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-muted-foreground gap-2">
                    <div>
                      Created on {new Date(sub.createdAt).toLocaleDateString()}
                    </div>
                    {sub.isActive && sub.nextRunAt && (
                      <div className="font-medium text-primary-600 dark:text-primary-400">
                        Next order processing on: {new Date(sub.nextRunAt).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
