import React, { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { adminApi } from '../../../lib/api';
import { TopProductData } from '../../../types';

export default function TopProducts({ token }: { token: string }) {
  const [products, setProducts] = useState<TopProductData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getTopProductsReport(token)
      .then((res: any) => setProducts(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="p-5 space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between">
            <div className="skeleton h-4 w-32 rounded" />
            <div className="skeleton h-4 w-16 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-muted-foreground">
        <Trophy className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
        No sales data yet
      </div>
    );
  }

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);

  return (
    <div className="divide-y divide-border">
      {products.map((p, i) => (
        <div key={p.productId} className="px-5 py-3 flex items-center justify-between hover:bg-muted/50 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 rounded-full bg-primary-500/10 text-primary-500 flex items-center justify-center text-xs font-bold">
              {i + 1}
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">{p.name}</p>
              <p className="text-xs text-muted-foreground">{p.quantitySold} units sold</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-mono font-medium">{formatPrice(p.revenue)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
