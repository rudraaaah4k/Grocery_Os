import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, User } from 'lucide-react';
import { adminApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import ImageUpload from '../../components/admin/ImageUpload';
import { toast } from 'sonner';

export default function TestimonialsPage() {
  const { accessToken } = useAuth();
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    customerName: '',
    customerRole: '',
    avatarUrl: '',
    rating: 5,
    message: '',
    isPublished: true,
  });

  const fetchTestimonials = useCallback(async () => {
    try {
      const data: any = await adminApi.listTestimonials(accessToken!);
      setTestimonials(data.testimonials || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load testimonials');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    fetchTestimonials();
  }, [fetchTestimonials]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await adminApi.updateTestimonial(accessToken!, editingId, formData);
        toast.success('Testimonial updated');
      } else {
        await adminApi.createTestimonial(accessToken!, formData);
        toast.success('Testimonial created');
      }
      setShowModal(false);
      fetchTestimonials();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save testimonial');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this testimonial?')) return;
    try {
      await adminApi.deleteTestimonial(accessToken!, id);
      toast.success('Testimonial deleted');
      fetchTestimonials();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete testimonial');
    }
  };

  const openModal = (item?: any) => {
    if (item) {
      setEditingId(item.id);
      setFormData({
        customerName: item.customerName,
        customerRole: item.customerRole || '',
        avatarUrl: item.avatarUrl || '',
        rating: item.rating,
        message: item.message,
        isPublished: item.isPublished,
      });
    } else {
      setEditingId(null);
      setFormData({
        customerName: '',
        customerRole: '',
        avatarUrl: '',
        rating: 5,
        message: '',
        isPublished: true,
      });
    }
    setShowModal(true);
  };

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Testimonials</h1>
          <p className="text-muted-foreground mt-1">Manage customer testimonials shown on the storefront</p>
        </div>
        <Button onClick={() => openModal()} className="gap-2">
          <Plus className="w-4 h-4" />
          Create Testimonial
        </Button>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-6 py-4 font-medium">Customer</th>
              <th className="px-6 py-4 font-medium">Rating</th>
              <th className="px-6 py-4 font-medium">Message</th>
              <th className="px-6 py-4 font-medium">Status</th>
              <th className="px-6 py-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {testimonials.map(item => (
              <tr key={item.id} className="hover:bg-muted/50 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0 overflow-hidden">
                      {item.avatarUrl ? (
                        <img src={item.avatarUrl.startsWith('/') ? `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:3000'}${item.avatarUrl}` : item.avatarUrl} alt={item.customerName} className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-5 h-5 text-muted-foreground" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{item.customerName}</p>
                      <p className="text-xs text-muted-foreground">{item.customerRole}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex text-yellow-400 text-xs">
                    {'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <p className="text-xs text-muted-foreground truncate max-w-xs">{item.message}</p>
                </td>
                <td className="px-6 py-4">
                  <Badge variant={item.isPublished ? 'success' : 'secondary'}>
                    {item.isPublished ? 'Published' : 'Hidden'}
                  </Badge>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={() => openModal(item)}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(item.id)} className="text-destructive">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {testimonials.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                  No testimonials found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <Modal title={editingId ? 'Edit Testimonial' : 'Create Testimonial'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-foreground/80">Avatar</label>
              <ImageUpload
                token={accessToken!}
                value={formData.avatarUrl}
                onChange={(url: string) => setFormData({ ...formData, avatarUrl: url })}
                className="w-32 h-32 mx-auto rounded-full overflow-hidden"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-medium text-foreground/80">Customer Name</label>
                <input
                  required
                  value={formData.customerName}
                  onChange={e => setFormData({ ...formData, customerName: e.target.value })}
                  className="w-full bg-transparent border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary-500 transition-colors"
                  placeholder="Jane Doe"
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-foreground/80">Role / Title (Optional)</label>
                <input
                  value={formData.customerRole}
                  onChange={e => setFormData({ ...formData, customerRole: e.target.value })}
                  className="w-full bg-transparent border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary-500 transition-colors"
                  placeholder="Verified Buyer"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-foreground/80">Rating</label>
              <select
                value={formData.rating}
                onChange={e => setFormData({ ...formData, rating: Number(e.target.value) })}
                className="w-full bg-transparent border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary-500 transition-colors"
              >
                {[5, 4, 3, 2, 1].map(num => (
                  <option key={num} value={num}>{num} Stars</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-foreground/80">Message</label>
              <textarea
                required
                value={formData.message}
                onChange={e => setFormData({ ...formData, message: e.target.value })}
                className="w-full bg-transparent border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary-500 transition-colors min-h-[100px]"
                placeholder="Great products and fast delivery!"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isPublished}
                onChange={e => setFormData({ ...formData, isPublished: e.target.checked })}
                className="rounded border-border text-primary-500 focus:ring-primary-500"
              />
              Published
            </label>
            <div className="pt-4 flex justify-end gap-3">
              <Button type="button" variant="ghost" onClick={() => setShowModal(false)}>Cancel</Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
