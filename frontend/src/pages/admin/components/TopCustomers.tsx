import React, { useEffect, useState } from 'react';
import { adminApi } from '../../../lib/api';
import { TopCustomerData } from '../../../types';

export default function TopCustomers({ token }: { token: string }) {
  const [data, setData] = useState<TopCustomerData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    adminApi.getTopCustomers(token)
      .then((res: any) => setData(res.data))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, [token]);

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);

  if (isLoading) {
    return (
      <div className="p-5 space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="skeleton h-4 w-32 rounded" />
              <div className="skeleton h-3 w-24 rounded" />
            </div>
            <div className="skeleton h-5 w-20 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-muted-foreground">
        No customer data available yet.
      </div>
    );
  }

  return (
    <div className="divide-y divide-border">
      {data.map((customer, index) => (
        <div key={customer.id || index} className="px-5 py-3 flex items-center justify-between hover:bg-muted/50 transition-colors">
          <div>
            <p className="text-sm font-medium text-foreground">{customer.name}</p>
            <p className="text-xs text-muted-foreground">
              {customer.email} · {customer.orderCount} orders
            </p>
          </div>
          <div className="text-sm font-mono font-bold text-foreground">
            {formatPrice(customer.totalSpend)}
          </div>
        </div>
      ))}
    </div>
  );
}
