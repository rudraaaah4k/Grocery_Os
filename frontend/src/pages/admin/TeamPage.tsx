import React, { useState, useEffect, useCallback } from 'react';
import { Shield, ShieldAlert, CheckCircle2, XCircle, Plus, MoreVertical } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../lib/api';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import { toast } from 'sonner';

const PERMISSIONS = [
  { id: 'PRODUCTS', label: 'Products & Categories' },
  { id: 'ORDERS', label: 'Orders' },
  { id: 'INVENTORY', label: 'Inventory' },
  { id: 'CUSTOMERS', label: 'Customers' },
  { id: 'COUPONS', label: 'Coupons' },
  { id: 'MARKETING', label: 'Marketing' },
  { id: 'REPORTS', label: 'Reports' },
  { id: 'SETTINGS', label: 'Settings' },
];

export default function TeamPage() {
  const { accessToken, user: currentUser } = useAuth();
  const [team, setTeam] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);

  const fetchTeam = useCallback(async () => {
    setLoading(true);
    try {
      const data: any = await adminApi.getTeam(accessToken!);
      setTeam(data.team);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { fetchTeam(); }, [fetchTeam]);

  const handleStatusToggle = async (userId: string, currentStatus: boolean) => {
    if (userId === currentUser?.id) {
      toast.error('You cannot deactivate your own account');
      return;
    }
    try {
      await adminApi.updateTeamMember(accessToken!, userId, { isActive: !currentStatus });
      toast.success(currentStatus ? 'User deactivated' : 'User activated');
      fetchTeam();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleRoleToggle = async (userId: string, currentRole: string) => {
    if (userId === currentUser?.id) {
      toast.error('You cannot change your own role');
      return;
    }
    const newRole = currentRole === 'ADMIN' ? 'STAFF' : 'ADMIN';
    try {
      await adminApi.updateTeamMember(accessToken!, userId, { role: newRole });
      toast.success(`Role changed to ${newRole}`);
      fetchTeam();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-display font-bold">Team Management</h1>
          <p className="text-foreground/60 text-sm">Manage staff and administrators for your store.</p>
        </div>
        <Button onClick={() => setShowInviteModal(true)}>
          <Plus className="w-4 h-4 mr-2" /> Invite Member
        </Button>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 flex justify-center">
            <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : team.length === 0 ? (
          <div className="p-8 text-center text-foreground/50">No team members found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-foreground/5 border-b border-border">
                <tr>
                  <th className="px-6 py-4 font-semibold">Name</th>
                  <th className="px-6 py-4 font-semibold">Role</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold">Joined</th>
                  <th className="px-6 py-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {team.map((member) => (
                  <tr key={member.id} className="hover:bg-foreground/5">
                    <td className="px-6 py-4">
                      <div className="font-medium text-foreground">{member.name}</div>
                      <div className="text-foreground/50 text-xs">{member.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      {member.role === 'ADMIN' ? (
                        <Badge variant="accent"><ShieldAlert className="w-3 h-3 mr-1" /> Admin</Badge>
                      ) : (
                        <div className="flex flex-col gap-1 items-start">
                          <Badge variant="secondary"><Shield className="w-3 h-3 mr-1" /> Staff</Badge>
                          {member.permissions && member.permissions.length > 0 ? (
                            <span className="text-[10px] text-foreground/50">{member.permissions.length} specific permissions</span>
                          ) : (
                            <span className="text-[10px] text-foreground/50">Full access</span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {member.isActive ? (
                        <Badge variant="success"><CheckCircle2 className="w-3 h-3 mr-1" /> Active</Badge>
                      ) : (
                        <Badge variant="danger"><XCircle className="w-3 h-3 mr-1" /> Inactive</Badge>
                      )}
                    </td>
                    <td className="px-6 py-4 text-foreground/60 text-xs">
                      {new Date(member.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {member.id !== currentUser?.id ? (
                        <div className="flex justify-end gap-2">
                          {member.role === 'STAFF' && (
                            <Button variant="ghost" size="sm" onClick={() => { setSelectedUser(member); setShowEditModal(true); }}>
                              Permissions
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" onClick={() => handleRoleToggle(member.id, member.role)}>
                            Make {member.role === 'ADMIN' ? 'Staff' : 'Admin'}
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleStatusToggle(member.id, member.isActive)} className={member.isActive ? 'text-red-500' : 'text-green-500'}>
                            {member.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-foreground/40 italic">You</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showInviteModal && (
        <InviteModal
          token={accessToken!}
          onClose={() => setShowInviteModal(false)}
          onSuccess={() => { setShowInviteModal(false); fetchTeam(); }}
        />
      )}

      {showEditModal && selectedUser && (
        <EditPermissionsModal
          token={accessToken!}
          user={selectedUser}
          onClose={() => setShowEditModal(false)}
          onSuccess={() => { setShowEditModal(false); fetchTeam(); }}
        />
      )}
    </div>
  );
}

function EditPermissionsModal({ token, user, onClose, onSuccess }: { token: string; user: any; onClose: () => void; onSuccess: () => void }) {
  const [permissions, setPermissions] = useState<string[]>(user.permissions || []);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminApi.updateTeamMember(token, user.id, { permissions });
      toast.success('Permissions updated successfully!');
      onSuccess();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal onClose={onClose} title={`Edit Permissions: ${user.name}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground/80">Permissions (Leave all unchecked for full access)</label>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {PERMISSIONS.map(p => (
              <label key={p.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={permissions.includes(p.id)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setPermissions([...permissions, p.id]);
                    } else {
                      setPermissions(permissions.filter(id => id !== p.id));
                    }
                  }}
                  className="rounded border-border text-primary-500 focus:ring-primary-500"
                />
                {p.label}
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Save Permissions'}</Button>
        </div>
      </form>
    </Modal>
  );
}

function InviteModal({ token, onClose, onSuccess }: { token: string; onClose: () => void; onSuccess: () => void }) {
  const [formData, setFormData] = useState<{ name: string; email: string; role: string; permissions: string[] }>({ name: '', email: '', role: 'STAFF', permissions: [] });
  const [submitting, setSubmitting] = useState(false);
  const [tempPassword, setTempPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res: any = await adminApi.inviteTeamMember(token, formData);
      setTempPassword(res.tempPassword);
      toast.success('Invitation sent!');
      // We don't close yet, we show the temp password
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (tempPassword) {
    return (
      <Modal onClose={onSuccess} title="Invitation Successful">
        <div className="space-y-4 text-center py-4">
          <div className="w-12 h-12 rounded-full bg-green-500/20 text-green-500 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p>User has been created successfully.</p>
          <div className="bg-foreground/5 border border-border p-4 rounded-lg font-mono text-xl tracking-wider select-all">
            {tempPassword}
          </div>
          <p className="text-xs text-foreground/50">
            Please share this temporary password securely. An email has also been sent (if configured).
          </p>
          <Button className="w-full mt-4" onClick={onSuccess}>Done</Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose} title="Invite Team Member">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
        <Input type="email" label="Email Address" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
        
        <div className="space-y-1">
          <label className="text-sm font-medium text-foreground/80">Role</label>
          <select
            value={formData.role}
            onChange={(e) => setFormData({ ...formData, role: e.target.value, permissions: e.target.value === 'ADMIN' ? [] : formData.permissions })}
            className="w-full bg-transparent border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary-500 transition-colors"
          >
            <option value="STAFF">Staff (Limited Access)</option>
            <option value="ADMIN">Admin (Full Access)</option>
          </select>
        </div>

        {formData.role === 'STAFF' && (
          <div className="space-y-2 mt-4">
            <label className="text-sm font-medium text-foreground/80">Permissions (Leave all unchecked for full access)</label>
            <div className="grid grid-cols-2 gap-2">
              {PERMISSIONS.map(p => (
                <label key={p.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={formData.permissions.includes(p.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setFormData({ ...formData, permissions: [...formData.permissions, p.id] });
                      } else {
                        setFormData({ ...formData, permissions: formData.permissions.filter(id => id !== p.id) });
                      }
                    }}
                    className="rounded border-border text-primary-500 focus:ring-primary-500"
                  />
                  {p.label}
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 mt-6">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={submitting}>{submitting ? 'Sending...' : 'Send Invite'}</Button>
        </div>
      </form>
    </Modal>
  );
}
