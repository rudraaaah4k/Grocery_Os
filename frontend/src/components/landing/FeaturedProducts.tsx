import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingCart, Plus } from 'lucide-react';
import { publicApi } from '../../lib/api';
import { Product } from '../../types';
import { useCart } from '../../context/CartContext';
import { useStore } from '../../context/StoreContext';
import { PriceTagBadge } from '../ui/Badge';
import { ProductCardSkeleton } from '../ui/Skeleton';
import Button from '../ui/Button';

export default function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { addItem, isInCart } = useCart();
  const { store } = useStore();

  useEffect(() => {
    publicApi.getProducts({ featured: 'true', limit: '8', ...(store?.slug ? { store: store.slug } : {}) })
      .then((data: any) => setProducts(data.products || []))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, [store?.slug]);

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);

  return (
    <section id="featured" className="py-20 bg-muted/30">
      <div className="container-custom">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex items-end justify-between mb-12"
        >
          <div>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-2">
              Featured Products
            </h2>
            <p className="text-muted-foreground">
              Handpicked fresh favorites at great prices
            </p>
          </div>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : products.map((product, i) => {
                const hasDiscount = product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price);
                const discount = hasDiscount
                  ? Math.round((1 - Number(product.price) / Number(product.compareAtPrice!)) * 100)
                  : 0;
                const defaultVariant = product.variants?.[0];
                const inStock = defaultVariant && (defaultVariant.inventory?.quantityInStock ?? 0) > 0;

                return (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <div className="group rounded-2xl bg-surface border border-border overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-primary-500/10 hover:-translate-y-1">
                      {/* Image placeholder */}
                      <Link to={`/products/${product.slug}`} className="block relative">
                        <div className="aspect-[4/3] bg-gradient-to-br from-primary-100 to-primary-50 dark:from-primary-900/30 dark:to-primary-800/20 flex items-center justify-center overflow-hidden">
                          {product.imageUrl || (product.images && product.images.length > 0) ? (
                            <img 
                              src={product.imageUrl || product.images[0]} 
                              alt={product.name}
                              className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-500 bg-white" 
                            />
                          ) : (
                            <span className="text-5xl">
                              {product.category?.slug === 'fruits-vegetables' ? '🥬' :
                               product.category?.slug === 'dairy-eggs' ? '🥛' :
                               product.category?.slug === 'bakery-bread' ? '🍞' :
                               product.category?.slug === 'pantry-staples' ? '🫙' :
                               product.category?.slug === 'snacks-beverages' ? '☕' :
                               product.category?.slug === 'meat-seafood' ? '🥩' : '🛒'}
                            </span>
                          )}
                        </div>
                        {hasDiscount && (
                          <div className="absolute top-3 left-0">
                            <PriceTagBadge>{discount}% OFF</PriceTagBadge>
                          </div>
                        )}
                        {!inStock && (
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                            <span className="bg-white text-black text-xs font-bold px-3 py-1 rounded-full">Out of Stock</span>
                          </div>
                        )}
                      </Link>

                      {/* Details */}
                      <div className="p-4">
                        {product.category && (
                          <p className="text-xs text-muted-foreground mb-1">{product.category.name}</p>
                        )}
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
                          <button
                            onClick={() => defaultVariant && addItem(product, defaultVariant)}
                            disabled={!inStock || !defaultVariant || isInCart(defaultVariant.id)}
                            className={`p-2 rounded-xl transition-all duration-200 ${
                              (defaultVariant && isInCart(defaultVariant.id))
                                ? 'bg-primary-500 text-white'
                                : 'bg-primary-500/10 text-primary-500 hover:bg-primary-500 hover:text-white'
                            } disabled:opacity-50`}
                            aria-label={`Add ${product.name} to cart`}
                          >
                            {(defaultVariant && isInCart(defaultVariant.id)) ? (
                              <ShoppingCart className="w-4 h-4" />
                            ) : (
                              <Plus className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          per {product.unit}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
        </div>

      </div>
    </section>
  );
}
