import React, { useEffect, useState } from 'react';
import { adminApi } from '../../lib/api';
import { StoreSubscription } from '../../types';
import Button from '../../components/ui/Button';
import { toast } from 'sonner';
import { CreditCard, CheckCircle2, AlertCircle } from 'lucide-react';

export default function BillingPage() {
  const token = localStorage.getItem('token') || '';
  const [subscription, setSubscription] = useState<StoreSubscription | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);

  const fetchSubscription = () => {
    setIsLoading(true);
    adminApi.getSubscriptionStatus(token)
      .then((res: any) => setSubscription(res.data))
      .catch((err) => toast.error(err.message || 'Failed to load subscription'))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchSubscription();
  }, [token]);

  const handleSubscribe = async () => {
    setIsProcessing(true);
    try {
      const res: any = await adminApi.createSubscription(token);
      toast.success('Subscription created/updated successfully');
      setSubscription(res.data);
    } catch (err: any) {
      toast.error(err.message || 'Failed to create subscription');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel your subscription? You will lose access to premium features.')) {
      return;
    }
    
    setIsProcessing(true);
    try {
      const res: any = await adminApi.cancelSubscription(token);
      toast.success('Subscription cancelled');
      setSubscription(res.data);
    } catch (err: any) {
      toast.error(err.message || 'Failed to cancel subscription');
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const isPro = subscription?.plan === 'PRO' && subscription?.status !== 'canceled';

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Billing & Subscription</h1>
        <p className="text-muted-foreground">Manage your platform subscription plan</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Current Plan Card */}
        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <CreditCard className="w-6 h-6 text-primary-500" />
            <h2 className="text-xl font-bold">Current Plan</h2>
          </div>
          
          <div className="mb-6">
            <p className="text-sm text-muted-foreground mb-1">Status</p>
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                subscription?.status === 'active' || subscription?.status === 'pending'
                  ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                  : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
              }`}>
                {subscription?.status === 'active' || subscription?.status === 'pending' ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                {subscription?.status?.toUpperCase() || 'UNKNOWN'}
              </span>
            </div>
          </div>

          <div className="mb-6">
            <p className="text-sm text-muted-foreground mb-1">Plan Level</p>
            <p className="text-2xl font-bold font-mono">{subscription?.plan || 'FREE'}</p>
          </div>

          {subscription?.currentPeriodEnd && (
            <div className="mb-6">
              <p className="text-sm text-muted-foreground mb-1">Current Period Ends</p>
              <p className="font-medium">{new Date(subscription.currentPeriodEnd).toLocaleDateString()}</p>
            </div>
          )}

          <div className="border-t border-border pt-6 flex gap-3">
            {!isPro ? (
              <Button onClick={handleSubscribe} isLoading={isProcessing} className="flex-1">
                Upgrade to PRO
              </Button>
            ) : (
              <Button onClick={handleCancel} isLoading={isProcessing} variant="outline" className="flex-1 text-red-500 hover:text-red-600 hover:bg-red-50">
                Cancel Subscription
              </Button>
            )}
          </div>
        </div>

        {/* Plan Details */}
        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
          <h2 className="text-xl font-bold mb-6">Plan Features</h2>
          
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold text-lg mb-2">FREE Plan</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-500" /> Basic Storefront</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-500" /> Up to 50 Products</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-500" /> Standard Support</li>
              </ul>
            </div>
            
            <div className="pt-4 border-t border-border">
              <h3 className="font-semibold text-lg mb-2 text-primary-500">PRO Plan (₹2999/mo)</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary-500" /> Unlimited Products</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary-500" /> Advanced Analytics (LTV & Segments)</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary-500" /> Team Management</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary-500" /> Priority Support</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
