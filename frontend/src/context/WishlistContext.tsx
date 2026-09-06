import React, { createContext, useContext, ReactNode, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { wishlistApi } from '../lib/api';
import { toast } from 'sonner';

interface WishlistContextType {
  items: string[];
  addItem: (productId: string) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  toggleItem: (productId: string) => Promise<void>;
  isWishlisted: (productId: string) => boolean;
  isLoading: boolean;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { isAuthenticated, accessToken } = useAuth();

  useEffect(() => {
    if (isAuthenticated && accessToken) {
      setIsLoading(true);
      wishlistApi.getWishlist(accessToken)
        .then((res) => {
          setItems((res as any).items.map((i: any) => i.productId));
        })
        .catch((err) => console.error('Failed to load wishlist:', err))
        .finally(() => setIsLoading(false));
    } else {
      setItems([]);
    }
  }, [isAuthenticated, accessToken]);

  const addItem = async (productId: string) => {
    if (items.includes(productId)) return;
    
    // Optimistic UI update
    setItems((prev) => [...prev, productId]);
    
    if (isAuthenticated && accessToken) {
      try {
        await wishlistApi.addToWishlist(accessToken, productId);
        toast.success('Added to wishlist');
      } catch (err) {
        // Revert on failure
        setItems((prev) => prev.filter((id) => id !== productId));
        toast.error('Failed to add to wishlist');
      }
    } else {
      toast.success('Added to wishlist (local)');
    }
  };

  const removeItem = async (productId: string) => {
    if (!items.includes(productId)) return;

    // Optimistic UI update
    setItems((prev) => prev.filter((id) => id !== productId));

    if (isAuthenticated && accessToken) {
      try {
        await wishlistApi.removeFromWishlist(accessToken, productId);
        toast.success('Removed from wishlist');
      } catch (err) {
        // Revert on failure
        setItems((prev) => [...prev, productId]);
        toast.error('Failed to remove from wishlist');
      }
    } else {
      toast.success('Removed from wishlist (local)');
    }
  };

  const toggleItem = async (productId: string) => {
    if (items.includes(productId)) {
      await removeItem(productId);
    } else {
      await addItem(productId);
    }
  };

  const isWishlisted = (productId: string) => items.includes(productId);

  return (
    <WishlistContext.Provider value={{ items, addItem, removeItem, toggleItem, isWishlisted, isLoading }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
}
