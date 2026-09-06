import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, Megaphone } from 'lucide-react';
import { adminApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import { toast } from 'sonner';

export default function AnnouncementsPage() {
  const { accessToken } = useAuth();
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    audience: 'ALL',
    isActive: true,
  });

  const fetchAnnouncements = useCallback(async () => {
    try {
      const data: any = await adminApi.listAnnouncements(accessToken!);
      setAnnouncements(data.announcements || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load announcements');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await adminApi.updateAnnouncement(accessToken!, editingId, formData);
        toast.success('Announcement updated');
      } else {
        await adminApi.createAnnouncement(accessToken!, formData);
        toast.success('Announcement created');
      }
      setShowModal(false);
      fetchAnnouncements();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save announcement');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this announcement?')) return;
    try {
      await adminApi.deleteAnnouncement(accessToken!, id);
      toast.success('Announcement deleted');
      fetchAnnouncements();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete announcement');
    }
  };

  const openModal = (item?: any) => {
    if (item) {
      setEditingId(item.id);
      setFormData({
        title: item.title,
        message: item.message,
        audience: item.audience,
        isActive: item.isActive,
      });
    } else {
      setEditingId(null);
      setFormData({
        title: '',
        message: '',
        audience: 'ALL',
        isActive: true,
      });
    }
    setShowModal(true);
  };

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Announcements</h1>
          <p className="text-muted-foreground mt-1">Manage announcements shown to your customers</p>
        </div>
        <Button onClick={() => openModal()} className="gap-2">
          <Plus className="w-4 h-4" />
          Create Announcement
        </Button>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-6 py-4 font-medium">Title & Message</th>
              <th className="px-6 py-4 font-medium">Audience</th>
              <th className="px-6 py-4 font-medium">Status</th>
              <th className="px-6 py-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {announcements.map(item => (
              <tr key={item.id} className="hover:bg-muted/50 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center shrink-0">
                      <Megaphone className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{item.title}</p>
                      <p className="text-xs text-muted-foreground truncate max-w-xs">{item.message}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <Badge variant="secondary">{item.audience}</Badge>
                </td>
                <td className="px-6 py-4">
                  <Badge variant={item.isActive ? 'success' : 'secondary'}>
                    {item.isActive ? 'Active' : 'Inactive'}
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
            {announcements.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">
                  No announcements found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <Modal title={editingId ? 'Edit Announcement' : 'Create Announcement'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-foreground/80">Title</label>
              <input
                required
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                className="w-full bg-transparent border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary-500 transition-colors"
                placeholder="Holiday Sale!"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-foreground/80">Message</label>
              <textarea
                required
                value={formData.message}
                onChange={e => setFormData({ ...formData, message: e.target.value })}
                className="w-full bg-transparent border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary-500 transition-colors min-h-[100px]"
                placeholder="Get 20% off all organic items..."
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-foreground/80">Audience</label>
              <select
                value={formData.audience}
                onChange={e => setFormData({ ...formData, audience: e.target.value })}
                className="w-full bg-transparent border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary-500 transition-colors"
              >
                <option value="ALL">All Customers</option>
                <option value="GUESTS">Guests Only</option>
                <option value="REGISTERED">Registered Users</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                className="rounded border-border text-primary-500 focus:ring-primary-500"
              />
              Active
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
