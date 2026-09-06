import React, { useState, useEffect, useCallback } from 'react';
import { Store, Settings, Clock, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../lib/api';
import { Store as StoreType, StoreTiming } from '../../types';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import Toggle from '../../components/ui/Toggle';
import Button from '../../components/ui/Button';
import { toast } from 'sonner';

type Tab = 'profile' | 'preferences' | 'hours';
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function SettingsPage() {
  const { accessToken } = useAuth();
  const [tab, setTab] = useState<Tab>('profile');
  const [store, setStore] = useState<StoreType | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSettings = useCallback(async () => {
    try {
      const data: any = await adminApi.getSettings(accessToken!);
      setStore(data.store);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  if (loading || !store) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const tabs = [
    { key: 'profile' as const, label: 'Store Profile', icon: <Store className="w-4 h-4" /> },
    { key: 'preferences' as const, label: 'Preferences', icon: <Settings className="w-4 h-4" /> },
    { key: 'hours' as const, label: 'Business Hours', icon: <Clock className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Settings</h1>
        <p className="text-sm text-foreground/60 mt-1">Configure your store profile and preferences</p>
      </div>

      <div className="flex gap-1 p-1 bg-foreground/5 rounded-lg w-fit">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${
              tab === t.key ? 'bg-card text-foreground shadow-sm' : 'text-foreground/60 hover:text-foreground'
            }`}
          >
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      <div className="bg-card border border-border rounded-xl p-6">
        {tab === 'profile' && <ProfileTab token={accessToken!} store={store} onSaved={fetchSettings} />}
        {tab === 'preferences' && <PreferencesTab token={accessToken!} store={store} onSaved={fetchSettings} />}
        {tab === 'hours' && <HoursTab token={accessToken!} timings={store.timings || []} onSaved={fetchSettings} />}
      </div>
    </div>
  );
}

function ProfileTab({ token, store, onSaved }: { token: string; store: StoreType; onSaved: () => void }) {
  const [form, setForm] = useState({
    name: store.name,
    description: store.description || '',
    email: store.email || '',
    phone: store.phone || '',
    addressLine1: store.addressLine1 || '',
    addressLine2: store.addressLine2 || '',
    city: store.city || '',
    state: store.state || '',
    postalCode: store.postalCode || '',
    logoUrl: store.logoUrl || '',
    bannerUrl: store.bannerUrl || '',
  });
  const [saving, setSaving] = useState(false);
  const set = (key: string, value: string) => setForm((p) => ({ ...p, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateProfile(token, form);
      toast.success('Store profile updated');
      onSaved();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl">
      <Input label="Store Name" value={form.name} onChange={(e) => set('name', e.target.value)} />
      <Textarea label="Description" value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} />

      <div className="grid grid-cols-2 gap-4">
        <Input label="Email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
        <Input label="Phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
      </div>

      <Input label="Address Line 1" value={form.addressLine1} onChange={(e) => set('addressLine1', e.target.value)} />
      <Input label="Address Line 2" value={form.addressLine2} onChange={(e) => set('addressLine2', e.target.value)} />

      <div className="grid grid-cols-3 gap-4">
        <Input label="City" value={form.city} onChange={(e) => set('city', e.target.value)} />
        <Input label="State" value={form.state} onChange={(e) => set('state', e.target.value)} />
        <Input label="Postal Code" value={form.postalCode} onChange={(e) => set('postalCode', e.target.value)} />
      </div>

      <Input label="Logo URL" value={form.logoUrl} onChange={(e) => set('logoUrl', e.target.value)} placeholder="https://..." />
      <Input label="Banner URL" value={form.bannerUrl} onChange={(e) => set('bannerUrl', e.target.value)} placeholder="https://..." />

      <Button type="submit" disabled={saving}>
        <Save className="w-4 h-4 mr-2" /> {saving ? 'Saving...' : 'Save Changes'}
      </Button>
    </form>
  );
}

function PreferencesTab({ token, store, onSaved }: { token: string; store: StoreType; onSaved: () => void }) {
  const s = store.settings;
  const [form, setForm] = useState({
    taxPercent: String(s?.taxPercent ?? 0),
    lowStockThreshold: String(s?.lowStockThreshold ?? 10),
    expiryAlertDays: String(s?.expiryAlertDays ?? 7),
    allowGuestCheckout: s?.allowGuestCheckout ?? false,
    maintenanceMode: s?.maintenanceMode ?? false,
    isPickupEnabled: store.isPickupEnabled,
    isDeliveryEnabled: store.isDeliveryEnabled,
    currency: store.currency,
    metaTitle: s?.metaTitle || '',
    metaDescription: s?.metaDescription || '',
  });
  const [saving, setSaving] = useState(false);
  const set = (key: string, value: unknown) => setForm((p) => ({ ...p, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updatePreferences(token, {
        taxPercent: parseFloat(form.taxPercent) || 0,
        lowStockThreshold: parseInt(form.lowStockThreshold) || 10,
        expiryAlertDays: parseInt(form.expiryAlertDays) || 7,
        allowGuestCheckout: form.allowGuestCheckout,
        maintenanceMode: form.maintenanceMode,
        isPickupEnabled: form.isPickupEnabled,
        isDeliveryEnabled: form.isDeliveryEnabled,
        currency: form.currency,
        metaTitle: form.metaTitle || null,
        metaDescription: form.metaDescription || null,
      });
      toast.success('Preferences updated');
      onSaved();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
      <div>
        <h3 className="text-sm font-semibold mb-3">Tax & Inventory</h3>
        <div className="grid grid-cols-3 gap-4">
          <Input label="Tax (%)" type="number" step="0.01" value={form.taxPercent} onChange={(e) => set('taxPercent', e.target.value)} />
          <Input label="Low Stock Threshold" type="number" value={form.lowStockThreshold} onChange={(e) => set('lowStockThreshold', e.target.value)} />
          <Input label="Expiry Alert (days)" type="number" value={form.expiryAlertDays} onChange={(e) => set('expiryAlertDays', e.target.value)} />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-3">Order Settings</h3>
        <div className="space-y-3">
          <Toggle checked={form.isPickupEnabled} onChange={(v) => set('isPickupEnabled', v)} label="Pickup" description="Allow customers to pick up orders" />
          <Toggle checked={form.isDeliveryEnabled} onChange={(v) => set('isDeliveryEnabled', v)} label="Delivery" description="Allow delivery orders" />
          <Toggle checked={form.allowGuestCheckout} onChange={(v) => set('allowGuestCheckout', v)} label="Guest Checkout" description="Allow checkout without an account" />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-3">SEO</h3>
        <div className="space-y-4">
          <Input label="Meta Title" value={form.metaTitle} onChange={(e) => set('metaTitle', e.target.value)} />
          <Textarea label="Meta Description" value={form.metaDescription} onChange={(e) => set('metaDescription', e.target.value)} rows={2} />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-3 text-red-500">Danger Zone</h3>
        <Toggle checked={form.maintenanceMode} onChange={(v) => set('maintenanceMode', v)} label="Maintenance Mode" description="Temporarily disable the storefront" />
      </div>

      <Button type="submit" disabled={saving}>
        <Save className="w-4 h-4 mr-2" /> {saving ? 'Saving...' : 'Save Preferences'}
      </Button>
    </form>
  );
}

function HoursTab({ token, timings, onSaved }: { token: string; timings: StoreTiming[]; onSaved: () => void }) {
  const [hours, setHours] = useState<Array<{ dayOfWeek: number; openTime: string; closeTime: string; isClosed: boolean }>>(
    DAYS.map((_, i) => {
      const existing = timings.find((t) => t.dayOfWeek === i);
      return {
        dayOfWeek: i,
        openTime: existing?.openTime || '09:00',
        closeTime: existing?.closeTime || '21:00',
        isClosed: existing?.isClosed ?? false,
      };
    })
  );
  const [saving, setSaving] = useState(false);

  const updateDay = (index: number, field: string, value: unknown) => {
    setHours((prev) => prev.map((h, i) => (i === index ? { ...h, [field]: value } : h)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateHours(token, { timings: hours });
      toast.success('Business hours updated');
      onSaved();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl">
      <div className="space-y-3">
        {hours.map((h, i) => (
          <div
            key={i}
            className={`flex items-center gap-4 p-3 rounded-lg transition-colors ${h.isClosed ? 'bg-foreground/5 opacity-60' : ''}`}
          >
            <span className="w-24 text-sm font-medium">{DAYS[i]}</span>
            <Toggle checked={!h.isClosed} onChange={(v) => updateDay(i, 'isClosed', !v)} />
            {!h.isClosed && (
              <>
                <input
                  type="time"
                  value={h.openTime}
                  onChange={(e) => updateDay(i, 'openTime', e.target.value)}
                  className="h-9 px-2 rounded-md border border-border bg-background text-sm text-foreground"
                />
                <span className="text-foreground/40">to</span>
                <input
                  type="time"
                  value={h.closeTime}
                  onChange={(e) => updateDay(i, 'closeTime', e.target.value)}
                  className="h-9 px-2 rounded-md border border-border bg-background text-sm text-foreground"
                />
              </>
            )}
            {h.isClosed && <span className="text-sm text-foreground/50 italic">Closed</span>}
          </div>
        ))}
      </div>

      <Button type="submit" disabled={saving}>
        <Save className="w-4 h-4 mr-2" /> {saving ? 'Saving...' : 'Save Hours'}
      </Button>
    </form>
  );
}
