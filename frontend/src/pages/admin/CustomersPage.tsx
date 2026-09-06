import React, { useState, useEffect, useCallback } from 'react';
import { Users, Mail, Phone, ShoppingBag, Eye } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../lib/api';
import { CustomerSummary, CustomerDetail, Pagination } from '../../types';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Toggle from '../../components/ui/Toggle';
import { toast } from 'sonner';

export default function CustomersPage() {
  const { accessToken } = useAuth();
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const fetchCustomers = useCallback(async (page = 1) => {
    setIsLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: '20' };
      if (search) params.search = search;
      const data: any = await adminApi.listCustomers(accessToken!, params);
      setCustomers(data.customers);
      setPagination(data.pagination);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [accessToken, search]);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  const handleToggleActive = async (id: string, isActive: boolean) => {
    try {
      await adminApi.updateCustomerStatus(accessToken!, id, { isActive });
      toast.success(isActive ? 'Customer activated' : 'Customer deactivated');
      fetchCustomers(pagination.page);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Customer',
      render: (c: CustomerSummary) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary-500/10 flex items-center justify-center shrink-0 text-primary-500 font-semibold text-sm">
            {c.avatarUrl
              ? <img src={c.avatarUrl} alt={c.name} className="w-full h-full rounded-full object-cover" />
              : c.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="font-medium">{c.name}</p>
            <p className="text-xs text-foreground/50 flex items-center gap-1"><Mail className="w-3 h-3" /> {c.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (c: CustomerSummary) => c.phone ? (
        <span className="text-sm flex items-center gap-1"><Phone className="w-3 h-3 text-foreground/40" /> {c.phone}</span>
      ) : <span className="text-foreground/30">—</span>,
    },
    {
      key: 'orders',
      header: 'Orders',
      render: (c: CustomerSummary) => (
        <span className="font-mono flex items-center gap-1"><ShoppingBag className="w-3.5 h-3.5 text-foreground/40" /> {c.orderCount}</span>
      ),
    },
    {
      key: 'spend',
      header: 'Total Spend',
      render: (c: CustomerSummary) => <span className="font-mono font-semibold">₹{c.totalSpend.toFixed(2)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (c: CustomerSummary) => (
        <Toggle
          checked={c.isActive}
          onChange={(val) => handleToggleActive(c.id, val)}
          label={c.isActive ? 'Active' : 'Inactive'}
        />
      ),
    },
    {
      key: 'joined',
      header: 'Joined',
      render: (c: CustomerSummary) => <span className="text-xs text-foreground/60">{new Date(c.createdAt).toLocaleDateString()}</span>,
    },
    {
      key: 'actions',
      header: '',
      className: 'w-16',
      render: (c: CustomerSummary) => (
        <button
          onClick={(e) => { e.stopPropagation(); setSelectedId(c.id); }}
          className="p-2 rounded-md hover:bg-foreground/10 text-foreground/50 hover:text-foreground transition-colors"
        >
          <Eye className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Customers</h1>
        <p className="text-sm text-foreground/60 mt-1">View customers who have ordered from your store</p>
      </div>

      <DataTable
        columns={columns}
        data={customers}
        pagination={pagination}
        onPageChange={(p) => fetchCustomers(p)}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name, email, or phone..."
        isLoading={isLoading}
        emptyMessage="No customers yet"
        onRowClick={(c) => setSelectedId(c.id)}
      />

      {selectedId && (
        <CustomerDetailModal
          token={accessToken!}
          customerId={selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}

function CustomerDetailModal({
  token,
  customerId,
  onClose,
}: {
  token: string;
  customerId: string;
  onClose: () => void;
}) {
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data: any = await adminApi.getCustomer(token, customerId);
        setCustomer(data.customer);
      } catch (err: any) {
        toast.error(err.message);
        onClose();
      } finally {
        setLoading(false);
      }
    })();
  }, [token, customerId]);

  if (loading || !customer) {
    return (
      <Modal onClose={onClose} title="Customer Details">
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose} title={customer.name}>
      <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-2">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary-500/10 flex items-center justify-center text-primary-500 text-2xl font-bold">
            {customer.avatarUrl
              ? <img src={customer.avatarUrl} alt="" className="w-full h-full rounded-full object-cover" />
              : customer.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-lg font-semibold">{customer.name}</p>
            <p className="text-sm text-foreground/60">{customer.email}</p>
            {customer.phone && <p className="text-sm text-foreground/60">{customer.phone}</p>}
            <p className="text-xs text-foreground/40 mt-1">Joined {new Date(customer.createdAt).toLocaleDateString()}</p>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold mb-3">Recent Orders ({customer.orders.length})</h3>
          {customer.orders.length === 0 ? (
            <p className="text-sm text-foreground/40">No orders yet</p>
          ) : (
            <div className="space-y-2">
              {customer.orders.map((o) => (
                <div key={o.id} className="flex items-center justify-between p-3 bg-foreground/5 rounded-lg">
                  <div>
                    <p className="font-mono text-sm font-semibold">{o.orderNumber}</p>
                    <p className="text-xs text-foreground/50">{new Date(o.createdAt).toLocaleDateString()} · {o._count?.items ?? 0} items</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-semibold text-sm">₹{Number(o.grandTotal).toFixed(2)}</p>
                    <Badge variant={o.status === 'COMPLETED' ? 'success' : o.status === 'CANCELLED' ? 'danger' : 'warning'}>
                      {o.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
