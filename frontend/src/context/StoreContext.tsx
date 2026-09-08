import React, { createContext, useContext, useState, useEffect } from 'react';
import { publicApi } from '../lib/api';
import { useTheme } from './ThemeContext';

interface StoreSettings {
  taxPercent: number;
  allowGuestCheckout: boolean;
  theme: string;
  currency: string;
}

interface Store {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  bannerUrl?: string;
  settings?: StoreSettings;
  currency: string;
  isPickupEnabled: boolean;
  isDeliveryEnabled: boolean;
}

interface StoreContextType {
  store: Store | null;
  loading: boolean;
  error: string | null;
}

const StoreContext = createContext<StoreContextType>({
  store: null,
  loading: true,
  error: null,
});

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useState<Store | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { setTheme } = useTheme();

  useEffect(() => {
    async function initStore() {
      try {
        // Resolve slug from URL params or hostname
        const searchParams = new URLSearchParams(window.location.search);
        let slug = searchParams.get('store');

        if (!slug) {
          const hostname = window.location.hostname;
          if (
            hostname !== 'localhost' && 
            !hostname.startsWith('www.') &&
            !hostname.endsWith('.vercel.app') &&
            !hostname.endsWith('.onrender.com')
          ) {
            // e.g. "fresh-mart.groceryos.com" -> "fresh-mart"
            const parts = hostname.split('.');
            if (parts.length > 2) {
              slug = parts[0];
            }
          }
        }

        const data: any = await publicApi.getStore(slug || undefined);
        setStore(data.store);
        
        if (data.store.settings?.theme) {
          setTheme(data.store.settings.theme as 'light' | 'dark' | 'system');
        }
      } catch (err: any) {
        console.error('Failed to load store:', err);
        setError(err.message || 'Store not found');
      } finally {
        setLoading(false);
      }
    }

    initStore();
  }, [setTheme]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <h1 className="text-2xl font-bold text-red-500 mb-2">Error</h1>
        <p className="text-foreground/80">{error}</p>
      </div>
    );
  }

  return (
    <StoreContext.Provider value={{ store, loading, error }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  return useContext(StoreContext);
}
