import React, { useState, useEffect, useCallback } from 'react';
import { Archive, AlertTriangle, Plus, Minus, History, Package } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../lib/api';
import { InventoryItem, StockMovement, Pagination, StockMovementType } from '../../types';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Textarea from '../../components/ui/Textarea';
import Modal from '../../components/ui/Modal';
import { toast } from 'sonner';

export default function InventoryPage() {
  const { accessToken } = useAuth();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'low' | 'expiring'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [adjustProduct, setAdjustProduct] = useState<InventoryItem | null>(null);
  const [historyProduct, setHistoryProduct] = useState<{ id: string; name: string } | null>(null);

  const fetchInventory = useCallback(async (page = 1) => {
    setIsLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: '20' };
      if (search) params.search = search;
      if (filter === 'low') params.lowStock = 'true';
      if (filter === 'expiring') params.expiring = 'true';
      const data: any = await adminApi.listInventory(accessToken!, params);
      setInventory(data.inventory);
      setPagination(data.pagination);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [accessToken, search, filter]);

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  const columns = [
    {
      key: 'product',
      header: 'Product',
      render: (item: InventoryItem) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary-500/10 overflow-hidden shrink-0 flex items-center justify-center">
            {item.variant.product.imageUrl
              ? <img src={item.variant.product.imageUrl} alt="" className="w-full h-full object-cover" />
              : <Package className="w-5 h-5 text-primary-500/40" />}
          </div>
          <div>
            <p className="font-medium">{item.variant.product.name} ({item.variant.name})</p>
            <p className="text-xs text-foreground/50">
              {item.variant.sku && <span className="font-mono mr-2">{item.variant.sku}</span>}
              {item.variant.product.category?.name}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'stock',
      header: 'In Stock',
      render: (item: InventoryItem) => {
        const isLow = item.quantityInStock <= item.reorderLevel;
        const isOut = item.quantityInStock === 0;
        return (
          <div className="flex items-center gap-2">
            <span className={`font-mono font-semibold ${isOut ? 'text-red-500' : isLow ? 'text-amber-500' : 'text-foreground'}`}>
              {item.quantityInStock}
            </span>
            <span className="text-xs text-foreground/40">{item.variant.product.unit}</span>
            {isLow && <AlertTriangle className={`w-4 h-4 ${isOut ? 'text-red-500' : 'text-amber-500'}`} />}
          </div>
        );
      },
    },
    {
      key: 'reorderLevel',
      header: 'Reorder At',
      render: (item: InventoryItem) => <span className="font-mono text-foreground/60">{item.reorderLevel}</span>,
    },
    {
      key: 'batch',
      header: 'Batch / Location',
      render: (item: InventoryItem) => (
        <div className="text-xs text-foreground/60">
          {item.batchNumber && <p>Batch: {item.batchNumber}</p>}
          {item.location && <p>Loc: {item.location}</p>}
          {!item.batchNumber && !item.location && <span className="text-foreground/30">—</span>}
        </div>
      ),
    },
    {
      key: 'expiry',
      header: 'Expiry',
      render: (item: InventoryItem) => {
        if (!item.expiryDate) return <span className="text-foreground/30">—</span>;
        const date = new Date(item.expiryDate);
        const daysLeft = Math.ceil((date.getTime() - Date.now()) / 86400000);
        return (
          <Badge variant={daysLeft <= 0 ? 'danger' : daysLeft <= 7 ? 'warning' : 'secondary'}>
            {date.toLocaleDateString()}
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: '',
      className: 'w-32',
      render: (item: InventoryItem) => (
        <div className="flex gap-1">
          <button
            onClick={() => setAdjustProduct(item)}
            className="px-2 py-1 rounded-md bg-primary-500/10 text-primary-500 text-xs font-medium hover:bg-primary-500/20 transition-colors"
          >
            Adjust
          </button>
          <button
            onClick={() => setHistoryProduct({ id: item.variant.product.id, name: `${item.variant.product.name} (${item.variant.name})` })}
            className="p-1.5 rounded-md hover:bg-foreground/10 text-foreground/50 hover:text-foreground transition-colors"
          >
            <History className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Inventory</h1>
        <p className="text-sm text-foreground/60 mt-1">Track stock levels, adjust quantities, and monitor expiry</p>
      </div>

      <div className="flex gap-2">
        {(['all', 'low', 'expiring'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              filter === f ? 'bg-primary-500 text-white' : 'bg-foreground/5 text-foreground/60 hover:bg-foreground/10'
            }`}
          >
            {f === 'all' ? 'All Items' : f === 'low' ? '⚠️ Low Stock' : '🕐 Expiring Soon'}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={inventory}
        pagination={pagination}
        onPageChange={(p) => fetchInventory(p)}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by product name or SKU..."
        isLoading={isLoading}
        emptyMessage="No inventory items found"
      />

      {adjustProduct && (
        <StockAdjustModal
          token={accessToken!}
          item={adjustProduct}
          onClose={() => setAdjustProduct(null)}
          onSaved={() => { setAdjustProduct(null); fetchInventory(pagination.page); }}
        />
      )}

      {historyProduct && (
        <MovementHistoryModal
          token={accessToken!}
          productId={historyProduct.id}
          productName={historyProduct.name}
          onClose={() => setHistoryProduct(null)}
        />
      )}
    </div>
  );
}

function StockAdjustModal({
  token,
  item,
  onClose,
  onSaved,
}: {
  token: string;
  item: InventoryItem;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [type, setType] = useState<string>('RESTOCK');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const isAddition = ['RESTOCK', 'RETURN'].includes(type);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.adjustStock(token, item.variant.id, {
        type,
        quantity: parseInt(quantity),
        reason: reason || undefined,
      });
      toast.success('Stock adjusted');
      onSaved();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal onClose={onClose} title={`Adjust Stock — ${item.variant.product.name} (${item.variant.name})`}>
      <div className="mb-4 p-3 bg-foreground/5 rounded-lg">
        <p className="text-sm">Current stock: <span className="font-mono font-bold">{item.quantityInStock} {item.variant.product.unit}</span></p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Select label="Type" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="RESTOCK">Restock (add)</option>
          <option value="RETURN">Return (add)</option>
          <option value="ADJUSTMENT">Adjustment (remove)</option>
          <option value="DAMAGED">Damaged (remove)</option>
          <option value="EXPIRED">Expired (remove)</option>
        </Select>
        <Input label="Quantity" type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
        {quantity && (
          <p className="text-sm text-foreground/60">
            New stock: <span className="font-mono font-bold">
              {item.quantityInStock + (isAddition ? Math.abs(parseInt(quantity) || 0) : -Math.abs(parseInt(quantity) || 0))}
            </span>
          </p>
        )}
        <Textarea label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Optional note..." rows={2} />
        <div className="flex gap-3">
          <Button type="submit" disabled={saving} className="flex-1">
            {saving ? 'Adjusting...' : isAddition ? 'Add Stock' : 'Remove Stock'}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Modal>
  );
}

function MovementHistoryModal({
  token,
  productId,
  productName,
  onClose,
}: {
  token: string;
  productId: string;
  productName: string;
  onClose: () => void;
}) {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data: any = await adminApi.getStockMovements(token, productId, { limit: '50' });
        setMovements(data.movements);
      } catch (err: any) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [token, productId]);

  const typeColors: Record<string, string> = {
    RESTOCK: 'success', RETURN: 'success', SALE: 'info', ADJUSTMENT: 'warning', DAMAGED: 'danger', EXPIRED: 'danger',
  };

  return (
    <Modal onClose={onClose} title={`Stock History — ${productName}`}>
      <div className="max-h-[60vh] overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : movements.length === 0 ? (
          <p className="text-center text-foreground/40 py-8">No stock movements recorded</p>
        ) : (
          <div className="space-y-2">
            {movements.map((m) => (
              <div key={m.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    ['RESTOCK', 'RETURN'].includes(m.type) ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                  }`}>
                    {['RESTOCK', 'RETURN'].includes(m.type) ? <Plus className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant={typeColors[m.type] as any}>{m.type}</Badge>
                      <span className="font-mono font-semibold text-sm">
                        {['RESTOCK', 'RETURN'].includes(m.type) ? '+' : '-'}{m.quantity}
                      </span>
                    </div>
                    {m.reason && <p className="text-xs text-foreground/50 mt-0.5">{m.reason}</p>}
                  </div>
                </div>
                <div className="text-right text-xs text-foreground/50">
                  <p>{new Date(m.createdAt).toLocaleDateString()}</p>
                  {m.actor && <p>{m.actor.name}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
