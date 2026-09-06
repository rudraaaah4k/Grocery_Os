import React, { useState, useEffect } from 'react';
import { adminApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { BarChart3, Download, Users } from 'lucide-react';
import Button from '../../components/ui/Button';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  BarChart, Bar
} from 'recharts';

export default function ReportsPage() {
  const { accessToken } = useAuth();
  const [loading, setLoading] = useState(true);
  const [cohortData, setCohortData] = useState<any[]>([]);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res: any = await adminApi.getCohortRetention(accessToken!);
        setCohortData(res.data || []);
      } catch (err) {
        console.error('Failed to fetch cohort retention:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, [accessToken]);

  const handleExportOrders = async () => {
    try {
      const blob = await adminApi.exportOrdersCsv(accessToken!);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `orders-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      console.error('Failed to export orders:', err);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex justify-center">
        <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Reports</h1>
          <p className="text-muted-foreground mt-1">Detailed analytics and exports.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={handleExportOrders}>
            <Download className="w-4 h-4 mr-2" />
            Export Orders CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cohort Retention Table */}
        <div className="bg-surface rounded-2xl border border-border p-6 shadow-sm col-span-1 lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Users className="w-5 h-5 text-primary-500" />
              Cohort Retention
            </h2>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="pb-3 font-semibold">Cohort (Signup Month)</th>
                  <th className="pb-3 font-semibold text-right">Total Users</th>
                  <th className="pb-3 font-semibold text-right">Month 1</th>
                  <th className="pb-3 font-semibold text-right">Month 2</th>
                  <th className="pb-3 font-semibold text-right">Month 3</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {cohortData.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-muted-foreground">
                      No cohort data available yet.
                    </td>
                  </tr>
                ) : (
                  cohortData.map((row, idx) => (
                    <tr key={idx} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 font-medium">{row.cohort}</td>
                      <td className="py-3 text-right">{row.totalUsers}</td>
                      <td className="py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-primary-500" style={{ width: `${row.month1}%` }} />
                          </div>
                          <span className="w-10">{row.month1}%</span>
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-primary-400" style={{ width: `${row.month2}%` }} />
                          </div>
                          <span className="w-10">{row.month2}%</span>
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-primary-300" style={{ width: `${row.month3}%` }} />
                          </div>
                          <span className="w-10">{row.month3}%</span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
