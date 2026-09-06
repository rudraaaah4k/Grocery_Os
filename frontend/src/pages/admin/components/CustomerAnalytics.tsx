import React, { useEffect, useState } from 'react';
import { adminApi } from '../../../lib/api';
import { CustomerAnalyticsData } from '../../../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

export default function CustomerAnalytics({ token }: { token: string }) {
  const [data, setData] = useState<CustomerAnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    adminApi.getCustomerAnalytics(token)
      .then((res: any) => setData(res.data))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, [token]);

  if (isLoading) {
    return (
      <div className="h-[250px] flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!data || !data.segments || data.segments.length === 0 || data.segments.every(d => d.value === 0)) {
    return (
      <div className="h-[250px] flex items-center justify-center text-sm text-muted-foreground">
        No customer data available yet.
      </div>
    );
  }

  // VIP (Yellow), Regular (Green), New (Blue), At Risk (Red)
  const COLORS = ['#eab308', '#10b981', '#3b82f6', '#ef4444'];

  return (
    <div className="flex flex-col h-full">
      <div className="mb-4">
        <p className="text-sm text-foreground/60 mb-1">Avg Customer Lifetime Value (LTV)</p>
        <p className="text-2xl font-bold font-mono">₹{data.ltv.toFixed(2)}</p>
      </div>
      
      <div className="h-[200px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data.segments}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={75}
              paddingAngle={5}
              dataKey="value"
            >
              {data.segments.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip 
              formatter={(value: number) => [value, 'Customers']}
              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            />
            <Legend verticalAlign="bottom" height={36} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
