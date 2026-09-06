import React, { useState, useEffect, useCallback } from 'react';
import { ShoppingCart, Eye, Clock, Package, CheckCircle2, XCircle, Truck, ChevronRight, Download } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../lib/api';
import { Order, OrderStatus, Pagination } from '../../types';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Textarea from '../../components/ui/Textarea';
import { toast } from 'sonner';

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; icon: React.ReactNode }> = {
  PENDING: { label: 'Pending', color: 'warning', icon: <Clock className="w-3.5 h-3.5" /> },
  CONFIRMED: { label: 'Confirmed', color: 'info', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
  PACKING: { label: 'Packing', color: 'accent', icon: <Package className="w-3.5 h-3.5" /> },
  READY_FOR_PICKUP: { label: 'Ready', color: 'success', icon: <Truck className="w-3.5 h-3.5" /> },
  COMPLETED: { label: 'Completed', color: 'success', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
  CANCELLED: { label: 'Cancelled', color: 'danger', icon: <XCircle className="w-3.5 h-3.5" /> },
};

const STATUS_TABS: (OrderStatus | 'ALL')[] = ['ALL', 'PENDING', 'CONFIRMED', 'PACKING', 'READY_FOR_PICKUP', 'COMPLETED', 'CANCELLED'];

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  PENDING: 'CONFIRMED',
  CONFIRMED: 'PACKING',
  PACKING: 'READY_FOR_PICKUP',
  READY_FOR_PICKUP: 'COMPLETED',
};

export default function OrdersPage() {
  const { accessToken } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const fetchOrders = useCallback(async (page = 1) => {
    setIsLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: '20' };
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (search) params.search = search;
      const data: any = await adminApi.listOrders(accessToken!, params);
      setOrders(data.orders);
      setPagination(data.pagination);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [accessToken, statusFilter, search]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleStatusUpdate = async (orderId: string, status: string) => {
    try {
      await adminApi.updateOrderStatus(accessToken!, orderId, { status });
      toast.success(`Order status updated to ${status}`);
      fetchOrders(pagination.page);
      if (selectedOrder?.id === orderId) {
        // Refetch order detail
        const data: any = await adminApi.getOrder(accessToken!, orderId);
        setSelectedOrder(data.order);
      }
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const blob = await adminApi.exportOrdersCsv(accessToken!);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `orders-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Export downloaded successfully');
    } catch (err: any) {
      toast.error(err.message || 'Failed to export orders');
    } finally {
      setIsExporting(false);
    }
  };

  const columns = [
    {
      key: 'orderNumber',
      header: 'Order',
      render: (o: Order) => (
        <div>
          <p className="font-mono font-semibold text-foreground">{o.orderNumber}</p>
          <p className="text-xs text-foreground/50">{new Date(o.createdAt).toLocaleDateString()}</p>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (o: Order) => (
        <div>
          <p className="font-medium">{o.user?.name || o.guestName || 'Guest'}</p>
          <p className="text-xs text-foreground/50">{o.user?.email || o.guestEmail}</p>
        </div>
      ),
    },
    {
      key: 'items',
      header: 'Items',
      render: (o: Order) => <span className="font-mono">{o._count?.items ?? o.items?.length ?? 0}</span>,
    },
    {
      key: 'total',
      header: 'Total',
      render: (o: Order) => <span className="font-mono font-semibold">₹{Number(o.grandTotal).toFixed(2)}</span>,
    },
    {
      key: 'payment',
      header: 'Payment',
      render: (o: Order) => (
        <Badge variant={o.paymentStatus === 'PAID' ? 'success' : o.paymentStatus === 'FAILED' ? 'danger' : 'warning'}>
          {o.paymentStatus}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (o: Order) => {
        const cfg = STATUS_CONFIG[o.status];
        return (
          <Badge variant={cfg.color as any}>
            <span className="flex items-center gap-1">{cfg.icon} {cfg.label}</span>
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: '',
      className: 'w-32',
      render: (o: Order) => {
        const next = NEXT_STATUS[o.status];
        return (
          <div className="flex gap-1">
            {next && (
              <button
                onClick={(e) => { e.stopPropagation(); handleStatusUpdate(o.id, next); }}
                className="px-2 py-1 rounded-md bg-primary-500/10 text-primary-500 text-xs font-medium hover:bg-primary-500/20 transition-colors flex items-center gap-1"
              >
                <ChevronRight className="w-3 h-3" /> {STATUS_CONFIG[next].label}
              </button>
            )}
            <button
              onClick={(e) => { e.stopPropagation(); setSelectedOrder(o); }}
              className="p-2 rounded-md hover:bg-foreground/10 text-foreground/50 hover:text-foreground transition-colors"
            >
              <Eye className="w-4 h-4" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Orders</h1>
          <p className="text-sm text-foreground/60 mt-1">View and manage customer orders</p>
        </div>
        <Button variant="secondary" onClick={handleExport} disabled={isExporting} className="gap-2">
          {isExporting ? <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <Download className="w-4 h-4" />}
          Export CSV
        </Button>
      </div>

      {/* Status tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1">
        {STATUS_TABS.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              statusFilter === s
                ? 'bg-primary-500 text-white'
                : 'bg-foreground/5 text-foreground/60 hover:bg-foreground/10 hover:text-foreground'
            }`}
          >
            {s === 'ALL' ? 'All' : STATUS_CONFIG[s].label}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={orders}
        pagination={pagination}
        onPageChange={(p) => fetchOrders(p)}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by order # or customer..."
        isLoading={isLoading}
        emptyMessage="No orders found"
        onRowClick={(o) => setSelectedOrder(o)}
      />

      {selectedOrder && (
        <OrderDetailModal
          token={accessToken!}
          orderId={selectedOrder.id}
          onClose={() => setSelectedOrder(null)}
          onStatusUpdate={(status) => handleStatusUpdate(selectedOrder.id, status)}
        />
      )}
    </div>
  );
}

function OrderDetailModal({
  token,
  orderId,
  onClose,
  onStatusUpdate,
}: {
  token: string;
  orderId: string;
  onClose: () => void;
  onStatusUpdate: (status: string) => void;
}) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data: any = await adminApi.getOrder(token, orderId);
        setOrder(data.order);
      } catch (err: any) {
        toast.error(err.message);
        onClose();
      } finally {
        setLoading(false);
      }
    })();
  }, [token, orderId]);

  if (loading || !order) {
    return (
      <Modal onClose={onClose} title="Order Details">
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </Modal>
    );
  }

  const cfg = STATUS_CONFIG[order.status];
  const next = NEXT_STATUS[order.status];

  return (
    <Modal onClose={onClose} title={`Order ${order.orderNumber}`}>
      <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-2">
        {/* Status + Actions */}
        <div className="flex items-center justify-between">
          <Badge variant={cfg.color as any} className="text-sm">
            <span className="flex items-center gap-1">{cfg.icon} {cfg.label}</span>
          </Badge>
          <div className="flex gap-2">
            {next && (
              <Button size="sm" onClick={() => onStatusUpdate(next)}>
                Move to {STATUS_CONFIG[next].label}
              </Button>
            )}
            {order.status !== 'CANCELLED' && order.status !== 'COMPLETED' && (
              <Button size="sm" variant="ghost" onClick={() => onStatusUpdate('CANCELLED')} className="text-red-500 hover:bg-red-500/10">
                Cancel
              </Button>
            )}
          </div>
        </div>

        {/* Customer info */}
        <div className="bg-foreground/5 rounded-lg p-4">
          <h3 className="text-sm font-semibold mb-2">Customer</h3>
          <p className="text-sm">{order.user?.name || order.guestName}</p>
          <p className="text-xs text-foreground/60">{order.user?.email || order.guestEmail}</p>
          {(order.user as any)?.phone && <p className="text-xs text-foreground/60">{(order.user as any).phone}</p>}
        </div>

        {/* Order items */}
        <div>
          <h3 className="text-sm font-semibold mb-2">Items</h3>
          <div className="space-y-2">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-primary-500/10 flex items-center justify-center shrink-0">
                    {item.product?.imageUrl
                      ? <img src={item.product.imageUrl} alt="" className="w-full h-full object-cover rounded" />
                      : <Package className="w-4 h-4 text-primary-500/40" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{item.productName}</p>
                    <p className="text-xs text-foreground/50">₹{Number(item.unitPrice).toFixed(2)} × {item.quantity}</p>
                  </div>
                </div>
                <span className="font-mono text-sm font-semibold">₹{Number(item.lineTotal).toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Totals */}
        <div className="bg-foreground/5 rounded-lg p-4 space-y-1.5">
          <div className="flex justify-between text-sm">
            <span className="text-foreground/60">Subtotal</span>
            <span className="font-mono">₹{Number(order.subtotal).toFixed(2)}</span>
          </div>
          {Number(order.discountTotal) > 0 && (
            <div className="flex justify-between text-sm text-green-600">
              <span>Discount{order.coupon ? ` (${order.coupon.code})` : ''}</span>
              <span className="font-mono">-₹{Number(order.discountTotal).toFixed(2)}</span>
            </div>
          )}
          {Number(order.taxTotal) > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-foreground/60">Tax</span>
              <span className="font-mono">₹{Number(order.taxTotal).toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-bold pt-1.5 border-t border-border">
            <span>Grand Total</span>
            <span className="font-mono">₹{Number(order.grandTotal).toFixed(2)}</span>
          </div>
        </div>

        {/* Meta */}
        <div className="text-xs text-foreground/50 space-y-1">
          <p>Type: {order.type} · Payment: {order.paymentMethod || 'N/A'} ({order.paymentStatus})</p>
          <p>Placed: {new Date(order.createdAt).toLocaleString()}</p>
          {order.customerNote && <p className="text-foreground/70 italic">Note: {order.customerNote}</p>}
        </div>
      </div>
    </Modal>
  );
}
