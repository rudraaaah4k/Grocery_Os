import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { publicApi } from '../../lib/api';
import { Category } from '../../types';
import { useStore } from '../../context/StoreContext';
import { CategoryCardSkeleton } from '../ui/Skeleton';
import { Apple, Milk, Croissant, Wheat, Coffee, Drumstick } from 'lucide-react';

const categoryIcons: Record<string, React.ReactNode> = {
  'fruits-vegetables': <Apple className="w-8 h-8" />,
  'dairy-eggs': <Milk className="w-8 h-8" />,
  'bakery-bread': <Croissant className="w-8 h-8" />,
  'pantry-staples': <Wheat className="w-8 h-8" />,
  'snacks-beverages': <Coffee className="w-8 h-8" />,
  'meat-seafood': <Drumstick className="w-8 h-8" />,
};

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { store } = useStore();

  useEffect(() => {
    publicApi.getCategories(store?.slug)
      .then((data: any) => setCategories(data.categories || []))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, [store?.slug]);

  return (
    <section id="categories" className="py-20">
      <div className="container-custom">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
            Shop by Category
          </h2>
          <p className="text-muted-foreground max-w-md mx-auto">
            Browse our carefully curated selection of fresh groceries and everyday essentials
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {isLoading
            ? Array.from({ length: 6 }).map((_, i) => <CategoryCardSkeleton key={i} />)
            : categories.map((cat, i) => (
                <motion.div
                  key={cat.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                >
                  <Link
                    to={`/products?category=${cat.slug}`}
                    className="group block rounded-2xl bg-surface border border-border p-6 text-center transition-all duration-300 hover:shadow-lg hover:shadow-primary-500/10 hover:-translate-y-1 hover:border-primary-500/30"
                  >
                    <div className="w-16 h-16 rounded-2xl bg-primary-500/10 dark:bg-primary-500/20 flex items-center justify-center mx-auto mb-3 text-primary-500 group-hover:bg-primary-500 group-hover:text-white transition-all duration-300">
                      {categoryIcons[cat.slug] || <Apple className="w-8 h-8" />}
                    </div>
                    <h3 className="font-medium text-sm text-foreground mb-1">{cat.name}</h3>
                    {cat._count && (
                      <p className="text-xs text-muted-foreground">
                        {cat._count.products} items
                      </p>
                    )}
                  </Link>
                </motion.div>
              ))}
        </div>
      </div>
    </section>
  );
}
