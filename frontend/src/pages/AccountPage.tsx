import React, { useState, useEffect, useCallback } from 'react';
import { Navigate, Link, useNavigate } from 'react-router-dom';
import { User, ShoppingBag, Package, Clock, CheckCircle2, XCircle, ChevronRight, MapPin, Plus, Trash2, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { orderApi, subscriptionApi } from '../lib/api';
import { Order, Pagination } from '../types';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';
import { toast } from 'sonner';
import { addressApi } from '../lib/api';

const STATUS_STYLE: Record<string, { variant: string; icon: React.ReactNode }> = {
  PENDING: { variant: 'warning', icon: <Clock className="w-3.5 h-3.5" /> },
  CONFIRMED: { variant: 'info', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
  PACKING: { variant: 'accent', icon: <Package className="w-3.5 h-3.5" /> },
  READY_FOR_PICKUP: { variant: 'success', icon: <ShoppingBag className="w-3.5 h-3.5" /> },
  COMPLETED: { variant: 'success', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
  CANCELLED: { variant: 'danger', icon: <XCircle className="w-3.5 h-3.5" /> },
};

export default function AccountPage() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<'orders' | 'addresses'>('orders');

  if (isLoading) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-background pt-24 flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </main>
      </>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-24 pb-16">
        <div className="max-w-4xl mx-auto px-4">
          {/* Profile header */}
          <div className="flex items-center gap-4 mb-8">
            <div className="w-16 h-16 rounded-full bg-primary-500/10 flex items-center justify-center text-primary-500 text-2xl font-bold">
              {user?.avatarUrl
                ? <img src={user.avatarUrl} alt="" className="w-full h-full rounded-full object-cover" />
                : user?.name?.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-display font-bold text-foreground">{user?.name}</h1>
              <p className="text-sm text-foreground/60">{user?.email}</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-4 border-b border-border mb-8">
            <button
              onClick={() => setActiveTab('orders')}
              className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${activeTab === 'orders' ? 'border-primary-500 text-primary-500' : 'border-transparent text-foreground/60 hover:text-foreground'}`}
            >
              My Orders
            </button>
            <button
              onClick={() => setActiveTab('addresses')}
              className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${activeTab === 'addresses' ? 'border-primary-500 text-primary-500' : 'border-transparent text-foreground/60 hover:text-foreground'}`}
            >
              Addresses
            </button>
            <Link
              to="/subscriptions"
              className="pb-3 px-1 text-sm font-medium border-b-2 border-transparent text-foreground/60 hover:text-foreground transition-colors"
            >
              Subscriptions
            </Link>
          </div>

          {activeTab === 'orders' ? <OrderHistory /> : <AddressBook />}
        </div>
      </main>
      <Footer />
    </>
  );
}

function OrderHistory() {
  const { accessToken } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 10, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const fetchOrders = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const data: any = await orderApi.getMyOrders(accessToken!, { page: String(page), limit: '10' });
      setOrders(data.orders);
      setPagination(data.pagination);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  if (loading) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-display font-bold">My Orders</h2>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="bg-card border border-border rounded-xl p-5 animate-pulse">
            <div className="h-4 bg-foreground/10 rounded w-1/3 mb-3" />
            <div className="h-3 bg-foreground/10 rounded w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-display font-bold">My Orders</h2>

      {orders.length === 0 ? (
        <div className="text-center py-12 bg-card border border-border rounded-xl">
          <ShoppingBag className="w-12 h-12 text-foreground/20 mx-auto mb-3" />
          <p className="text-foreground/50">No orders yet</p>
          <Link to="/">
            <Button className="mt-4" variant="secondary">Start Shopping</Button>
          </Link>
        </div>
      ) : (
        <>
          {orders.map((o) => {
            const s = STATUS_STYLE[o.status] || STATUS_STYLE.PENDING;
            return (
              <button
                key={o.id}
                onClick={() => setSelectedId(o.id)}
                className="w-full bg-card border border-border rounded-xl p-5 text-left hover:border-primary-500/30 transition-all group"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-mono font-bold">{o.orderNumber}</span>
                      <Badge variant={s.variant as any}>
                        <span className="flex items-center gap-1">{s.icon} {o.status.replace(/_/g, ' ')}</span>
                      </Badge>
                    </div>
                    <p className="text-sm text-foreground/50">
                      {new Date(o.createdAt).toLocaleDateString()} · {o._count?.items ?? o.items?.length ?? 0} items
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-lg">₹{Number(o.grandTotal).toFixed(2)}</span>
                    <ChevronRight className="w-5 h-5 text-foreground/30 group-hover:text-primary-500 transition-colors" />
                  </div>
                </div>
              </button>
            );
          })}

          {pagination.pages > 1 && (
            <div className="flex justify-center gap-2 pt-4">
              {Array.from({ length: pagination.pages }, (_, i) => (
                <button
                  key={i}
                  onClick={() => fetchOrders(i + 1)}
                  className={`w-8 h-8 rounded-md text-xs font-medium transition-colors ${
                    pagination.page === i + 1
                      ? 'bg-primary-500 text-white'
                      : 'bg-foreground/5 hover:bg-foreground/10 text-foreground/70'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {selectedId && (
        <OrderDetailModal
          token={accessToken!}
          orderId={selectedId}
          onClose={() => setSelectedId(null)}
          onCancelled={() => { setSelectedId(null); fetchOrders(pagination.page); }}
        />
      )}
    </div>
  );
}

function OrderDetailModal({
  token,
  orderId,
  onClose,
  onCancelled,
}: {
  token: string;
  orderId: string;
  onClose: () => void;
  onCancelled: () => void;
}) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [showRecurringModal, setShowRecurringModal] = useState(false);
  const [frequencyDays, setFrequencyDays] = useState<number>(7);
  const [creatingSub, setCreatingSub] = useState(false);
  const { addItem } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const data: any = await orderApi.getMyOrder(token, orderId);
        setOrder(data.order);
      } catch (err: any) {
        toast.error(err.message);
        onClose();
      } finally {
        setLoading(false);
      }
    })();
  }, [token, orderId]);

  const handleCancel = async () => {
    if (!order || !confirm('Are you sure you want to cancel this order?')) return;
    setCancelling(true);
    try {
      await orderApi.cancelMyOrder(token, order.id);
      toast.success('Order cancelled');
      onCancelled();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setCancelling(false);
    }
  };

  const handleReorder = async () => {
    if (!order) return;
    setReordering(true);
    try {
      const res: any = await orderApi.reorder(token, order.id);
      const { validItems, skippedItems } = res;

      if (validItems.length === 0) {
        toast.error('None of the items in this order are currently available.');
        return;
      }

      if (skippedItems.length > 0) {
        toast.warning(
          <div className="text-sm">
            <p className="font-bold mb-1">Some items could not be added:</p>
            <ul className="list-disc pl-4 space-y-1">
              {skippedItems.map((msg: string, i: number) => <li key={i}>{msg}</li>)}
            </ul>
          </div>,
          { duration: 5000 }
        );
      } else {
        toast.success('Items added to cart');
      }

      validItems.forEach((vi: any) => {
        addItem(vi.product, vi.quantity);
      });

      onClose();
      navigate('/cart');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setReordering(false);
    }
  };

  const handleMakeRecurring = async () => {
    if (!order) return;
    setCreatingSub(true);
    try {
      const items = order.items.map(i => ({
        productId: i.productId,
        quantity: i.quantity,
        productName: i.productName
      }));

      await subscriptionApi.createSubscription(token, {
        label: `Recurring ${order.orderNumber}`,
        items,
        frequencyDays,
        orderType: order.type,
        addressId: order.addressId
      });

      toast.success('Subscription created successfully');
      setShowRecurringModal(false);
      onClose();
      navigate('/subscriptions');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setCreatingSub(false);
    }
  };

  if (loading || !order) {
    return (
      <Modal onClose={onClose} title="Order Details">
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </Modal>
    );
  }

  const s = STATUS_STYLE[order.status] || STATUS_STYLE.PENDING;
  const canCancel = ['PENDING', 'CONFIRMED'].includes(order.status);

  return (
    <Modal onClose={onClose} title={`Order ${order.orderNumber}`}>
      <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-2">
        <div className="flex items-center justify-between">
          <Badge variant={s.variant as any}>
            <span className="flex items-center gap-1">{s.icon} {order.status.replace(/_/g, ' ')}</span>
          </Badge>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => setShowRecurringModal(true)}>
              Make Recurring
            </Button>
            <Button size="sm" variant="secondary" onClick={handleReorder} disabled={reordering}>
              <RefreshCw className={`w-4 h-4 mr-2 ${reordering ? 'animate-spin' : ''}`} />
              Reorder
            </Button>
            {canCancel && (
              <Button size="sm" variant="ghost" onClick={handleCancel} disabled={cancelling} className="text-red-500 hover:bg-red-500/10">
                {cancelling ? 'Cancelling...' : 'Cancel Order'}
              </Button>
            )}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold mb-2">Items</h3>
          <div className="space-y-2">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                <div>
                  <p className="text-sm font-medium">{item.productName}</p>
                  <p className="text-xs text-foreground/50">₹{Number(item.unitPrice).toFixed(2)} × {item.quantity}</p>
                </div>
                <span className="font-mono text-sm font-semibold">₹{Number(item.lineTotal).toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-foreground/5 rounded-lg p-4 space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-foreground/60">Subtotal</span>
            <span className="font-mono">₹{Number(order.subtotal).toFixed(2)}</span>
          </div>
          {Number(order.discountTotal) > 0 && (
            <div className="flex justify-between text-green-600">
              <span>Discount</span>
              <span className="font-mono">-₹{Number(order.discountTotal).toFixed(2)}</span>
            </div>
          )}
          {Number(order.taxTotal) > 0 && (
            <div className="flex justify-between">
              <span className="text-foreground/60">Tax</span>
              <span className="font-mono">₹{Number(order.taxTotal).toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold pt-1.5 border-t border-border">
            <span>Total</span>
            <span className="font-mono">₹{Number(order.grandTotal).toFixed(2)}</span>
          </div>
        </div>

        <div className="text-xs text-foreground/50 space-y-1">
          <p>Type: {order.type} · Payment: {order.paymentMethod || 'COD'} ({order.paymentStatus})</p>
          <p>Placed: {new Date(order.createdAt).toLocaleString()}</p>
          {order.customerNote && <p className="italic text-foreground/70">Note: {order.customerNote}</p>}
        </div>
      </div>

      {showRecurringModal && (
        <Modal onClose={() => setShowRecurringModal(false)} title="Create Subscription">
          <div className="space-y-4">
            <p className="text-sm text-foreground/80">
              Set up a recurring order for the items in this order. We'll automatically process it and use the latest prices.
            </p>
            <div>
              <label className="block text-sm font-medium mb-1">Frequency</label>
              <select 
                value={frequencyDays} 
                onChange={e => setFrequencyDays(Number(e.target.value))}
                className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-500"
              >
                <option value={7}>Every 7 days (Weekly)</option>
                <option value={14}>Every 14 days (Bi-weekly)</option>
                <option value={30}>Every 30 days (Monthly)</option>
              </select>
            </div>
            <Button 
              className="w-full" 
              onClick={handleMakeRecurring} 
              disabled={creatingSub}
            >
              {creatingSub ? 'Creating...' : 'Start Subscription'}
            </Button>
          </div>
        </Modal>
      )}
    </Modal>
  );
}

function AddressBook() {
  const { accessToken } = useAuth();
  const [addresses, setAddresses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);

  const fetchAddresses = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await addressApi.getAddresses(accessToken!);
      setAddresses(res.addresses);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { fetchAddresses(); }, [fetchAddresses]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this address?')) return;
    try {
      await addressApi.deleteAddress(accessToken!, id);
      toast.success('Address deleted');
      fetchAddresses();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      await addressApi.setDefaultAddress(accessToken!, id);
      toast.success('Default address updated');
      fetchAddresses();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return <div className="text-center py-12"><div className="w-8 h-8 mx-auto border-3 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-display font-bold">Saved Addresses</h2>
        <Button onClick={() => setShowAddForm(true)} size="sm">
          <Plus className="w-4 h-4 mr-2" /> Add Address
        </Button>
      </div>

      {addresses.length === 0 ? (
        <div className="text-center py-12 bg-card border border-border rounded-xl">
          <MapPin className="w-12 h-12 text-foreground/20 mx-auto mb-3" />
          <p className="text-foreground/50">No saved addresses</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {addresses.map(addr => (
            <div key={addr.id} className="bg-card border border-border rounded-xl p-5 relative group">
              {addr.isDefault && (
                <Badge variant="secondary" className="absolute top-4 right-4">Default</Badge>
              )}
              <h3 className="font-semibold mb-2">{addr.label}</h3>
              <p className="text-sm text-foreground/70 mb-4 h-10">
                {addr.line1}, {addr.line2 ? `${addr.line2}, ` : ''}{addr.city}, {addr.state} - {addr.postalCode}
              </p>
              <div className="flex gap-2">
                {!addr.isDefault && (
                  <Button variant="secondary" size="sm" onClick={() => handleSetDefault(addr.id)}>
                    Make Default
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => handleDelete(addr.id)} className="text-red-500 hover:bg-red-500/10">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddForm && (
        <AddressFormModal
          onClose={() => setShowAddForm(false)}
          onSuccess={() => { setShowAddForm(false); fetchAddresses(); }}
          token={accessToken!}
        />
      )}
    </div>
  );
}

function AddressFormModal({ onClose, onSuccess, token }: { onClose: () => void, onSuccess: () => void, token: string }) {
  const [formData, setFormData] = useState({
    label: 'Home',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    isDefault: false
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addressApi.addAddress(token, formData);
      toast.success('Address added successfully');
      onSuccess();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal onClose={onClose} title="Add New Address">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Label (e.g. Home, Work)" value={formData.label} onChange={(e) => setFormData({...formData, label: e.target.value})} required />
        <Input label="Address Line 1" value={formData.line1} onChange={(e) => setFormData({...formData, line1: e.target.value})} required />
        <Input label="Address Line 2 (Optional)" value={formData.line2} onChange={(e) => setFormData({...formData, line2: e.target.value})} />
        <div className="grid grid-cols-2 gap-4">
          <Input label="City" value={formData.city} onChange={(e) => setFormData({...formData, city: e.target.value})} required />
          <Input label="State" value={formData.state} onChange={(e) => setFormData({...formData, state: e.target.value})} required />
        </div>
        <Input label="Postal Code" value={formData.postalCode} onChange={(e) => setFormData({...formData, postalCode: e.target.value})} required />
        
        <label className="flex items-center gap-2 mt-4 cursor-pointer">
          <input type="checkbox" checked={formData.isDefault} onChange={(e) => setFormData({...formData, isDefault: e.target.checked})} className="rounded border-border bg-transparent text-primary-500 focus:ring-primary-500" />
          <span className="text-sm font-medium">Set as default address</span>
        </label>

        <div className="flex justify-end gap-3 mt-6">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Address'}</Button>
        </div>
      </form>
    </Modal>
  );
}
