import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ShoppingCart, Plus, Trash2 } from 'lucide-react';
import { wishlistApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { WishlistItem } from '../types';
import Button from '../components/ui/Button';

export default function WishlistPage() {
  const { accessToken } = useAuth();
  const { addItem, isInCart } = useCart();
  const { toggleItem } = useWishlist();
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (accessToken) {
      wishlistApi.getWishlist(accessToken)
        .then((data: any) => setWishlistItems(data.items || []))
        .catch(console.error)
        .finally(() => setIsLoading(false));
    }
  }, [accessToken]);

  const handleRemove = async (productId: string) => {
    await toggleItem(productId);
    setWishlistItems(prev => prev.filter(item => item.productId !== productId));
  };

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);

  return (
    <div className="min-h-screen bg-muted/30 pt-24 pb-20">
      <div className="container-custom">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-2">
              <Heart className="w-8 h-8 text-primary-500 fill-primary-500" />
              My Wishlist
            </h1>
            <p className="text-muted-foreground mt-2">
              Save your favorite items for later
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : wishlistItems.length === 0 ? (
          <div className="bg-surface rounded-2xl border border-border p-12 text-center">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4 text-muted-foreground">
              <Heart className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-medium text-foreground mb-2">Your wishlist is empty</h2>
            <p className="text-muted-foreground mb-6">
              Looks like you haven't saved any items yet.
            </p>
            <Link to="/">
              <Button>Start Shopping</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {wishlistItems.map((item, i) => {
              const product = item.product;
              const hasDiscount = product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price);
              const discount = hasDiscount
                ? Math.round((1 - Number(product.price) / Number(product.compareAtPrice!)) * 100)
                : 0;
              const defaultVariant = product.variants?.[0];
              const inStock = defaultVariant && (defaultVariant.inventory?.quantityInStock ?? 0) > 0;

              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="group rounded-2xl bg-surface border border-border overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1 relative"
                >
                  <button
                    onClick={() => handleRemove(product.id)}
                    className="absolute top-3 right-3 z-10 p-2 bg-surface/80 backdrop-blur rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <Link to={`/products/${product.slug}`} className="block relative">
                    <div className="aspect-[4/3] bg-gradient-to-br from-primary-100 to-primary-50 dark:from-primary-900/30 dark:to-primary-800/20 flex items-center justify-center text-5xl">
                      {product.category?.slug === 'fruits-vegetables' ? '🥬' :
                       product.category?.slug === 'dairy-eggs' ? '🥛' :
                       product.category?.slug === 'bakery-bread' ? '🍞' :
                       product.category?.slug === 'pantry-staples' ? '🫙' :
                       product.category?.slug === 'snacks-beverages' ? '☕' :
                       product.category?.slug === 'meat-seafood' ? '🥩' : '🛒'}
                    </div>
                    {hasDiscount && (
                      <div className="absolute top-3 left-0">
                        <span className="bg-destructive text-white text-xs font-bold px-3 py-1 rounded-r-lg">
                          {discount}% OFF
                        </span>
                      </div>
                    )}
                    {!inStock && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <span className="bg-white text-black text-xs font-bold px-3 py-1 rounded-full">Out of Stock</span>
                      </div>
                    )}
                  </Link>

                  <div className="p-4">
                    <Link to={`/products/${product.slug}`}>
                      <h3 className="font-medium text-sm text-foreground group-hover:text-primary-500 transition-colors line-clamp-1 mb-2">
                        {product.name}
                      </h3>
                    </Link>
                    <div className="flex items-center justify-between">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono font-bold text-lg text-foreground">
                          {formatPrice(Number(defaultVariant?.price || product.price))}
                        </span>
                        {hasDiscount && (
                          <span className="font-mono text-xs text-muted-foreground line-through">
                            {formatPrice(Number(product.compareAtPrice!))}
                          </span>
                        )}
                      </div>
                      <Button
                        onClick={() => defaultVariant && addItem(product, defaultVariant)}
                        disabled={!inStock || !defaultVariant || isInCart(defaultVariant.id)}
                        variant="secondary"
                        size="sm"
                      >
                        <ShoppingCart className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
