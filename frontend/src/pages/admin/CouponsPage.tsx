import React, { useState, useEffect, useCallback } from 'react';
import { Ticket, Plus, Pencil, Trash2, Percent, DollarSign } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../lib/api';
import { Coupon, Pagination } from '../../types';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Textarea from '../../components/ui/Textarea';
import Modal from '../../components/ui/Modal';
import Toggle from '../../components/ui/Toggle';
import { toast } from 'sonner';

export default function CouponsPage() {
  const { accessToken } = useAuth();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editCoupon, setEditCoupon] = useState<Coupon | null>(null);

  const fetchCoupons = useCallback(async (page = 1) => {
    setIsLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: '20' };
      if (search) params.search = search;
      const data: any = await adminApi.listCoupons(accessToken!, params);
      setCoupons(data.coupons);
      setPagination(data.pagination);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [accessToken, search]);

  useEffect(() => { fetchCoupons(); }, [fetchCoupons]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this coupon?')) return;
    try {
      await adminApi.deleteCoupon(accessToken!, id);
      toast.success('Coupon deleted');
      fetchCoupons(pagination.page);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const columns = [
    {
      key: 'code',
      header: 'Code',
      render: (c: Coupon) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-accent-500/10 flex items-center justify-center">
            <Ticket className="w-4 h-4 text-accent-500" />
          </div>
          <span className="font-mono font-bold text-foreground">{c.code}</span>
        </div>
      ),
    },
    {
      key: 'discount',
      header: 'Discount',
      render: (c: Coupon) => (
        <div className="flex items-center gap-1">
          {c.type === 'PERCENTAGE' ? <Percent className="w-3.5 h-3.5 text-foreground/40" /> : <DollarSign className="w-3.5 h-3.5 text-foreground/40" />}
          <span className="font-mono font-semibold">
            {c.type === 'PERCENTAGE' ? `${Number(c.value)}%` : `₹${Number(c.value).toFixed(2)}`}
          </span>
          {c.maxDiscount && c.type === 'PERCENTAGE' && (
            <span className="text-xs text-foreground/40">(max ₹{Number(c.maxDiscount)})</span>
          )}
        </div>
      ),
    },
    {
      key: 'usage',
      header: 'Usage',
      render: (c: Coupon) => (
        <span className="font-mono text-sm">
          {c.usageCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}
        </span>
      ),
    },
    {
      key: 'minOrder',
      header: 'Min Order',
      render: (c: Coupon) => c.minOrderValue
        ? <span className="font-mono text-sm">₹{Number(c.minOrderValue).toFixed(0)}</span>
        : <span className="text-foreground/30">—</span>,
    },
    {
      key: 'validity',
      header: 'Validity',
      render: (c: Coupon) => {
        const now = new Date();
        const expired = c.expiresAt && new Date(c.expiresAt) < now;
        const notStarted = c.startsAt && new Date(c.startsAt) > now;
        return expired
          ? <Badge variant="danger">Expired</Badge>
          : notStarted
          ? <Badge variant="warning">Upcoming</Badge>
          : <Badge variant={c.isActive ? 'success' : 'secondary'}>{c.isActive ? 'Active' : 'Inactive'}</Badge>;
      },
    },
    {
      key: 'actions',
      header: '',
      className: 'w-24',
      render: (c: Coupon) => (
        <div className="flex gap-1">
          <button onClick={(e) => { e.stopPropagation(); setEditCoupon(c); setShowModal(true); }}
            className="p-2 rounded-md hover:bg-foreground/10 text-foreground/50 hover:text-foreground transition-colors">
            <Pencil className="w-4 h-4" />
          </button>
          <button onClick={(e) => { e.stopPropagation(); handleDelete(c.id); }}
            className="p-2 rounded-md hover:bg-red-500/10 text-foreground/50 hover:text-red-500 transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Coupons</h1>
        <p className="text-sm text-foreground/60 mt-1">Create and manage discount codes</p>
      </div>

      <DataTable
        columns={columns}
        data={coupons}
        pagination={pagination}
        onPageChange={(p) => fetchCoupons(p)}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by code or description..."
        isLoading={isLoading}
        emptyMessage="No coupons yet. Create your first one!"
        actions={
          <Button onClick={() => { setEditCoupon(null); setShowModal(true); }}>
            <Plus className="w-4 h-4 mr-2" /> Add Coupon
          </Button>
        }
      />

      {showModal && (
        <CouponFormModal
          token={accessToken!}
          coupon={editCoupon}
          onClose={() => { setShowModal(false); setEditCoupon(null); }}
          onSaved={() => { setShowModal(false); setEditCoupon(null); fetchCoupons(pagination.page); }}
        />
      )}
    </div>
  );
}

function CouponFormModal({
  token,
  coupon,
  onClose,
  onSaved,
}: {
  token: string;
  coupon: Coupon | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!coupon;
  const [form, setForm] = useState({
    code: coupon?.code || '',
    description: coupon?.description || '',
    type: coupon?.type || 'PERCENTAGE',
    value: coupon ? String(coupon.value) : '',
    minOrderValue: coupon?.minOrderValue ? String(coupon.minOrderValue) : '',
    maxDiscount: coupon?.maxDiscount ? String(coupon.maxDiscount) : '',
    usageLimit: coupon?.usageLimit ? String(coupon.usageLimit) : '',
    perUserLimit: coupon?.perUserLimit ? String(coupon.perUserLimit) : '',
    isActive: coupon?.isActive !== false,
    startsAt: coupon?.startsAt ? new Date(coupon.startsAt).toISOString().slice(0, 16) : '',
    expiresAt: coupon?.expiresAt ? new Date(coupon.expiresAt).toISOString().slice(0, 16) : '',
  });
  const [saving, setSaving] = useState(false);
  const set = (key: string, value: unknown) => setForm((p) => ({ ...p, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: form.code,
        description: form.description || undefined,
        type: form.type,
        value: parseFloat(form.value),
        minOrderValue: form.minOrderValue ? parseFloat(form.minOrderValue) : null,
        maxDiscount: form.maxDiscount ? parseFloat(form.maxDiscount) : null,
        usageLimit: form.usageLimit ? parseInt(form.usageLimit) : null,
        perUserLimit: form.perUserLimit ? parseInt(form.perUserLimit) : null,
        isActive: form.isActive,
        startsAt: form.startsAt || null,
        expiresAt: form.expiresAt || null,
      };

      if (isEdit) {
        await adminApi.updateCoupon(token, coupon!.id, payload);
        toast.success('Coupon updated');
      } else {
        await adminApi.createCoupon(token, payload);
        toast.success('Coupon created');
      }
      onSaved();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal onClose={onClose} title={isEdit ? 'Edit Coupon' : 'New Coupon'}>
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
        <Input label="Code *" value={form.code} onChange={(e) => set('code', e.target.value.toUpperCase())} required placeholder="e.g. SAVE20" />
        <Textarea label="Description" value={form.description} onChange={(e) => set('description', e.target.value)} rows={2} placeholder="20% off on orders above ₹500" />

        <div className="grid grid-cols-2 gap-4">
          <Select label="Type" value={form.type} onChange={(e) => set('type', e.target.value)}>
            <option value="PERCENTAGE">Percentage (%)</option>
            <option value="FLAT">Flat Amount (₹)</option>
          </Select>
          <Input label="Value *" type="number" step="0.01" value={form.value} onChange={(e) => set('value', e.target.value)} required
            placeholder={form.type === 'PERCENTAGE' ? 'e.g. 20' : 'e.g. 100'} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input label="Min Order Value (₹)" type="number" value={form.minOrderValue} onChange={(e) => set('minOrderValue', e.target.value)} />
          {form.type === 'PERCENTAGE' && (
            <Input label="Max Discount (₹)" type="number" value={form.maxDiscount} onChange={(e) => set('maxDiscount', e.target.value)} />
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input label="Total Usage Limit" type="number" value={form.usageLimit} onChange={(e) => set('usageLimit', e.target.value)} placeholder="Unlimited" />
          <Input label="Per-User Limit" type="number" value={form.perUserLimit} onChange={(e) => set('perUserLimit', e.target.value)} placeholder="Unlimited" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input label="Starts At" type="datetime-local" value={form.startsAt} onChange={(e) => set('startsAt', e.target.value)} />
          <Input label="Expires At" type="datetime-local" value={form.expiresAt} onChange={(e) => set('expiresAt', e.target.value)} />
        </div>

        <Toggle checked={form.isActive} onChange={(v) => set('isActive', v)} label="Active" />

        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={saving} className="flex-1">{saving ? 'Saving...' : isEdit ? 'Update Coupon' : 'Create Coupon'}</Button>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Modal>
  );
}
