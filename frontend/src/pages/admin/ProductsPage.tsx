import React, { useState, useEffect, useCallback } from 'react';
import { Package, Plus, Pencil, Trash2, Tag, X, Upload, Download } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../lib/api';
import { Product, Category, Pagination } from '../../types';
import DataTable from '../../components/ui/DataTable';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Textarea from '../../components/ui/Textarea';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import Toggle from '../../components/ui/Toggle';
import { toast } from 'sonner';

type Tab = 'products' | 'categories';

export default function ProductsPage() {
  const { accessToken } = useAuth();
  const [tab, setTab] = useState<Tab>('products');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Products</h1>
          <p className="text-sm text-foreground/60 mt-1">Manage your product catalog and categories</p>
        </div>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 p-1 bg-foreground/5 rounded-lg w-fit">
        <button
          onClick={() => setTab('products')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
            tab === 'products' ? 'bg-card text-foreground shadow-sm' : 'text-foreground/60 hover:text-foreground'
          }`}
        >
          <Package className="inline w-4 h-4 mr-2" />Products
        </button>
        <button
          onClick={() => setTab('categories')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
            tab === 'categories' ? 'bg-card text-foreground shadow-sm' : 'text-foreground/60 hover:text-foreground'
          }`}
        >
          <Tag className="inline w-4 h-4 mr-2" />Categories
        </button>
      </div>

      {tab === 'products' ? <ProductsTab token={accessToken!} /> : <CategoriesTab token={accessToken!} />}
    </div>
  );
}

// ═══════════════════════════════════════
// Products Tab
// ═══════════════════════════════════════
function ProductsTab({ token }: { token: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);

  const fetchProducts = useCallback(async (page = 1) => {
    setIsLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: '20' };
      if (search) params.search = search;
      if (categoryFilter) params.category = categoryFilter;
      const data: any = await adminApi.listProducts(token, params);
      setProducts(data.products);
      setPagination(data.pagination);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [token, search, categoryFilter]);

  const fetchCategories = useCallback(async () => {
    try {
      const data: any = await adminApi.listCategories(token);
      setCategories(data.categories);
    } catch {}
  }, [token]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);
  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    try {
      await adminApi.deleteProduct(token, id);
      toast.success('Product deleted');
      fetchProducts(pagination.page);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleExport = async () => {
    try {
      const blob = await adminApi.exportProductsCsv(token);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `products-export-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      toast.error(err.message || 'Failed to export CSV');
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Product',
      render: (p: Product) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary-500/10 overflow-hidden shrink-0 flex items-center justify-center">
            {p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" /> : <Package className="w-5 h-5 text-primary-500/40" />}
          </div>
          <div>
            <p className="font-medium text-foreground">{p.name}</p>
            {p.sku && <p className="text-xs text-foreground/50 font-mono">{p.sku}</p>}
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (p: Product) => p.category?.name || <span className="text-foreground/30">—</span>,
    },
    {
      key: 'price',
      header: 'Price',
      render: (p: Product) => (
        <div>
          <span className="font-mono font-semibold">₹{Number(p.price).toFixed(2)}</span>
          {p.compareAtPrice && (
            <span className="text-xs text-foreground/40 line-through ml-2">₹{Number(p.compareAtPrice).toFixed(2)}</span>
          )}
        </div>
      ),
    },
    {
      key: 'stock',
      header: 'Stock',
      render: (p: Product) => {
        const qty = p.variants?.[0]?.inventory?.quantityInStock ?? 0;
        return (
          <Badge variant={qty <= 10 ? (qty === 0 ? 'danger' : 'warning') : 'success'}>
            {qty} {p.unit}
          </Badge>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (p: Product) => (
        <Badge variant={p.isActive ? 'success' : 'secondary'}>{p.isActive ? 'Active' : 'Inactive'}</Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-24',
      render: (p: Product) => (
        <div className="flex gap-1">
          <button onClick={(e) => { e.stopPropagation(); setEditProduct(p); setShowModal(true); }}
            className="p-2 rounded-md hover:bg-foreground/10 text-foreground/50 hover:text-foreground transition-colors">
            <Pencil className="w-4 h-4" />
          </button>
          <button onClick={(e) => { e.stopPropagation(); handleDelete(p.id); }}
            className="p-2 rounded-md hover:bg-red-500/10 text-foreground/50 hover:text-red-500 transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="flex gap-3 items-end">
        <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} label="Category">
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={products}
        pagination={pagination}
        onPageChange={(p) => fetchProducts(p)}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search products..."
        isLoading={isLoading}
        emptyMessage="No products yet. Create your first product!"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowImportModal(true)}>
              <Upload className="w-4 h-4 mr-2" /> Import
            </Button>
            <Button variant="outline" onClick={handleExport}>
              <Download className="w-4 h-4 mr-2" /> Export
            </Button>
            <Button onClick={() => { setEditProduct(null); setShowModal(true); }}>
              <Plus className="w-4 h-4 mr-2" /> Add Product
            </Button>
          </div>
        }
      />

      {showModal && (
        <ProductFormModal
          token={token}
          product={editProduct}
          categories={categories}
          onClose={() => { setShowModal(false); setEditProduct(null); }}
          onSaved={() => { setShowModal(false); setEditProduct(null); fetchProducts(pagination.page); }}
        />
      )}

      {showImportModal && (
        <ImportCsvModal
          token={token}
          onClose={() => setShowImportModal(false)}
          onSuccess={() => { setShowImportModal(false); fetchProducts(1); }}
        />
      )}
    </>
  );
}

function ImportCsvModal({ token, onClose, onSuccess }: { token: string; onClose: () => void; onSuccess: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{ successCount: number; errors: any[] } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setResult(null);
    try {
      const data = await adminApi.importProductsCsv(token, file);
      setResult(data);
      if (data.successCount > 0 && data.errors.length === 0) {
        toast.success(`Successfully imported ${data.successCount} products`);
        onSuccess();
      } else if (data.successCount > 0) {
        toast.success(`Imported ${data.successCount} products, but some rows had errors.`);
      }
    } catch (err: any) {
      toast.error(err.message || 'Import failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal onClose={onClose} title="Import Products CSV">
      <div className="space-y-4">
        {!result ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Upload a CSV file to import or update products. Match is done by product name (case-insensitive).
              Required columns: <code>name, price</code>.
            </p>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full"
              required
            />
            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={uploading || !file}>
                {uploading ? 'Importing...' : 'Import'}
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-muted/50 rounded-lg">
              <p className="font-medium">Import Results</p>
              <p className="text-sm text-muted-foreground">Successfully imported: {result.successCount} products.</p>
            </div>
            
            {result.errors.length > 0 && (
              <div className="space-y-2">
                <p className="font-medium text-destructive">Errors ({result.errors.length})</p>
                <div className="max-h-40 overflow-y-auto border border-border rounded-md text-sm">
                  <table className="w-full text-left">
                    <thead className="bg-muted sticky top-0">
                      <tr>
                        <th className="p-2 font-medium">Row</th>
                        <th className="p-2 font-medium">Error</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {result.errors.map((err, i) => (
                        <tr key={i}>
                          <td className="p-2">{err.row}</td>
                          <td className="p-2 text-destructive">{err.error}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            
            <div className="flex justify-end pt-4">
              <Button onClick={onSuccess}>Done</Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

// ═══════════════════════════════════════
// Product Form Modal
// ═══════════════════════════════════════
function ProductFormModal({
  token,
  product,
  categories,
  onClose,
  onSaved,
}: {
  token: string;
  product: Product | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!product;
  const [form, setForm] = useState({
    name: product?.name || '',
    description: product?.description || '',
    categoryId: product?.categoryId || product?.category?.id || '',
    sku: product?.sku || '',
    unit: product?.unit || 'pc',
    price: product ? String(product.price) : '',
    compareAtPrice: product?.compareAtPrice ? String(product.compareAtPrice) : '',
    costPrice: product?.costPrice ? String(product.costPrice) : '',
    imageUrl: product?.imageUrl || '',
    isFeatured: product?.isFeatured || false,
    isActive: product?.isActive !== false,
    tags: product?.tags?.join(', ') || '',
    quantityInStock: product?.variants?.[0]?.inventory?.quantityInStock != null ? String(product.variants[0].inventory.quantityInStock) : '0',
    reorderLevel: product?.variants?.[0]?.inventory?.reorderLevel != null ? String(product.variants[0].inventory.reorderLevel) : '10',
  });
  const [saving, setSaving] = useState(false);

  const set = (key: string, value: unknown) => setForm((p) => ({ ...p, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name: form.name,
        description: form.description || undefined,
        categoryId: form.categoryId || null,
        sku: form.sku || undefined,
        unit: form.unit,
        price: parseFloat(form.price),
        compareAtPrice: form.compareAtPrice ? parseFloat(form.compareAtPrice) : null,
        costPrice: form.costPrice ? parseFloat(form.costPrice) : null,
        imageUrl: form.imageUrl || undefined,
        isFeatured: form.isFeatured,
        isActive: form.isActive,
        tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      };

      if (!isEdit) {
        payload.quantityInStock = parseInt(form.quantityInStock) || 0;
        payload.reorderLevel = parseInt(form.reorderLevel) || 10;
      }

      if (isEdit) {
        await adminApi.updateProduct(token, product!.id, payload);
        toast.success('Product updated');
      } else {
        await adminApi.createProduct(token, payload);
        toast.success('Product created');
      }
      onSaved();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal onClose={onClose} title={isEdit ? 'Edit Product' : 'New Product'}>
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
        <Input label="Product Name *" value={form.name} onChange={(e) => set('name', e.target.value)} required />

        <div className="grid grid-cols-2 gap-4">
          <Input label="Price *" type="number" step="0.01" value={form.price} onChange={(e) => set('price', e.target.value)} required />
          <Input label="Compare at Price" type="number" step="0.01" value={form.compareAtPrice} onChange={(e) => set('compareAtPrice', e.target.value)} placeholder="Original price" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Select label="Category" value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
            <option value="">No category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select label="Unit" value={form.unit} onChange={(e) => set('unit', e.target.value)}>
            <option value="pc">Piece</option>
            <option value="kg">Kilogram</option>
            <option value="g">Gram</option>
            <option value="l">Litre</option>
            <option value="ml">Millilitre</option>
            <option value="dozen">Dozen</option>
            <option value="pack">Pack</option>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input label="SKU" value={form.sku} onChange={(e) => set('sku', e.target.value)} placeholder="e.g. FM-001" />
          <Input label="Cost Price" type="number" step="0.01" value={form.costPrice} onChange={(e) => set('costPrice', e.target.value)} />
        </div>

        <Textarea label="Description" value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} />

        <Input label="Image URL" value={form.imageUrl} onChange={(e) => set('imageUrl', e.target.value)} placeholder="https://..." />

        <Input label="Tags" value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="organic, fresh, dairy (comma-separated)" />

        {!isEdit && (
          <div className="grid grid-cols-2 gap-4">
            <Input label="Initial Stock" type="number" value={form.quantityInStock} onChange={(e) => set('quantityInStock', e.target.value)} />
            <Input label="Reorder Level" type="number" value={form.reorderLevel} onChange={(e) => set('reorderLevel', e.target.value)} />
          </div>
        )}

        <div className="flex gap-6">
          <Toggle checked={form.isFeatured} onChange={(v) => set('isFeatured', v)} label="Featured" />
          <Toggle checked={form.isActive} onChange={(v) => set('isActive', v)} label="Active" />
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={saving} className="flex-1">
            {saving ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Modal>
  );
}

// ═══════════════════════════════════════
// Categories Tab
// ═══════════════════════════════════════
function CategoriesTab({ token }: { token: string }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editCat, setEditCat] = useState<Category | null>(null);

  const fetchCategories = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      const data: any = await adminApi.listCategories(token, params);
      setCategories(data.categories);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [token, search]);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this category? Products will be unlinked.')) return;
    try {
      await adminApi.deleteCategory(token, id);
      toast.success('Category deleted');
      fetchCategories();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (c: Category) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary-500/10 overflow-hidden shrink-0 flex items-center justify-center">
            {c.imageUrl ? <img src={c.imageUrl} alt={c.name} className="w-full h-full object-cover" /> : <Tag className="w-5 h-5 text-primary-500/40" />}
          </div>
          <div>
            <p className="font-medium">{c.name}</p>
            {c.parent && <p className="text-xs text-foreground/50">in {c.parent.name}</p>}
          </div>
        </div>
      ),
    },
    { key: 'products', header: 'Products', render: (c: Category) => <span className="font-mono">{c._count?.products ?? 0}</span> },
    { key: 'sortOrder', header: 'Order', render: (c: Category) => <span className="font-mono text-foreground/60">{c.sortOrder}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (c: Category) => (
        <div className="flex gap-2">
          {c.isFeatured && <Badge variant="accent">Featured</Badge>}
          <Badge variant={c.isActive !== false ? 'success' : 'secondary'}>{c.isActive !== false ? 'Active' : 'Inactive'}</Badge>
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-24',
      render: (c: Category) => (
        <div className="flex gap-1">
          <button onClick={() => { setEditCat(c); setShowModal(true); }} className="p-2 rounded-md hover:bg-foreground/10 text-foreground/50 hover:text-foreground transition-colors">
            <Pencil className="w-4 h-4" />
          </button>
          <button onClick={() => handleDelete(c.id)} className="p-2 rounded-md hover:bg-red-500/10 text-foreground/50 hover:text-red-500 transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        data={categories}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search categories..."
        isLoading={isLoading}
        emptyMessage="No categories yet"
        actions={
          <Button onClick={() => { setEditCat(null); setShowModal(true); }}>
            <Plus className="w-4 h-4 mr-2" /> Add Category
          </Button>
        }
      />

      {showModal && (
        <CategoryFormModal
          token={token}
          category={editCat}
          categories={categories}
          onClose={() => { setShowModal(false); setEditCat(null); }}
          onSaved={() => { setShowModal(false); setEditCat(null); fetchCategories(); }}
        />
      )}
    </>
  );
}

function CategoryFormModal({
  token,
  category,
  categories,
  onClose,
  onSaved,
}: {
  token: string;
  category: Category | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!category;
  const [form, setForm] = useState({
    name: category?.name || '',
    description: category?.description || '',
    imageUrl: category?.imageUrl || '',
    isFeatured: category?.isFeatured || false,
    isActive: category?.isActive !== false,
    sortOrder: String(category?.sortOrder ?? 0),
    parentId: category?.parentId || '',
  });
  const [saving, setSaving] = useState(false);
  const set = (key: string, value: unknown) => setForm((p) => ({ ...p, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description || undefined,
        imageUrl: form.imageUrl || undefined,
        isFeatured: form.isFeatured,
        isActive: form.isActive,
        sortOrder: parseInt(form.sortOrder) || 0,
        parentId: form.parentId || null,
      };

      if (isEdit) {
        await adminApi.updateCategory(token, category!.id, payload);
        toast.success('Category updated');
      } else {
        await adminApi.createCategory(token, payload);
        toast.success('Category created');
      }
      onSaved();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal onClose={onClose} title={isEdit ? 'Edit Category' : 'New Category'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Category Name *" value={form.name} onChange={(e) => set('name', e.target.value)} required />
        <Textarea label="Description" value={form.description} onChange={(e) => set('description', e.target.value)} rows={2} />
        <Input label="Image URL" value={form.imageUrl} onChange={(e) => set('imageUrl', e.target.value)} />
        <Select label="Parent Category" value={form.parentId} onChange={(e) => set('parentId', e.target.value)}>
          <option value="">None (top-level)</option>
          {categories.filter((c) => c.id !== category?.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Input label="Sort Order" type="number" value={form.sortOrder} onChange={(e) => set('sortOrder', e.target.value)} />
        <div className="flex gap-6">
          <Toggle checked={form.isFeatured} onChange={(v) => set('isFeatured', v)} label="Featured" />
          <Toggle checked={form.isActive} onChange={(v) => set('isActive', v)} label="Active" />
        </div>
        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={saving} className="flex-1">{saving ? 'Saving...' : isEdit ? 'Update' : 'Create'}</Button>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Modal>
  );
}
