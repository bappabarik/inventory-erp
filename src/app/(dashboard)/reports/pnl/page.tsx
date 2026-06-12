// src/app/reports/pnl/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { getProfitAndLoss } from '@/actions/reports';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { ShieldAlert, TrendingUp, TrendingDown, DollarSign, Activity, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { PageError } from '@/components/shared/PageError';

type PnLData = {
  revenue: number;
  cogs: number;
  grossProfit: number;
  margin: number;
};


export default function PnLPage() {
  const [data, setData] = useState<PnLData | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const res = await getProfitAndLoss();
      if (res.success && res.data) {
        setData(res.data);
      } else {
        setError(res?.error || "Failed to fetch P&L data.");
      }
      setIsLoading(false);
    };
    fetchData();
  }, []);

    if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!data || error) {
      return <PageError error={error || 'Failed to fetch balance sheet data.'} />;
  }

  const isProfitable = data.grossProfit >= 0;

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 bg-slate-50 min-h-screen">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Profit & Loss Statement</h1>
        <p className="text-slate-500 mt-1">Real-time financial performance and margins.</p>
      </div>

      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="flex items-center gap-3 text-slate-500 mb-2">
            <DollarSign className="h-5 w-5 text-blue-500" />
            <h3 className="font-medium">Total Revenue</h3>
          </div>
          <p className="text-3xl font-black text-slate-900">₹{data.revenue.toFixed(2)}</p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="flex items-center gap-3 text-slate-500 mb-2">
            <Activity className="h-5 w-5 text-orange-500" />
            <h3 className="font-medium">Cost of Goods Sold</h3>
          </div>
          <p className="text-3xl font-black text-slate-900">₹{data.cogs.toFixed(2)}</p>
        </div>

        <div className={`p-6 rounded-xl shadow-sm border ${isProfitable ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3 text-slate-600 mb-2">
              {isProfitable ? <TrendingUp className="h-5 w-5 text-green-600" /> : <TrendingDown className="h-5 w-5 text-red-600" />}
              <h3 className="font-medium">Gross Profit</h3>
            </div>
            <span className={`text-sm font-bold px-2 py-1 rounded-md ${isProfitable ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
              {data.margin.toFixed(1)}% Margin
            </span>
          </div>
          <p className={`text-3xl font-black ${isProfitable ? 'text-green-700' : 'text-red-700'}`}>
            ₹{data.grossProfit.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Structured P&L Statement */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="bg-slate-900 px-6 py-4">
          <h2 className="text-lg font-bold text-white">Income Statement Summary</h2>
        </div>
        <Table>
          <TableBody>
            {/* Revenue Section */}
            <TableRow className="bg-slate-50">
              <TableCell colSpan={2} className="font-bold text-slate-500 uppercase tracking-wider text-xs pt-6">Operating Revenue</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="pl-8 font-medium">Sales Income</TableCell>
              <TableCell className="text-right font-medium">₹{data.revenue.toFixed(2)}</TableCell>
            </TableRow>
            <TableRow className="border-b-2 border-slate-200">
              <TableCell className="pl-4 font-bold">Total Revenue</TableCell>
              <TableCell className="text-right font-bold">₹{data.revenue.toFixed(2)}</TableCell>
            </TableRow>

            {/* COGS Section */}
            <TableRow className="bg-slate-50">
              <TableCell colSpan={2} className="font-bold text-slate-500 uppercase tracking-wider text-xs pt-6">Cost of Sales</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="pl-8 text-slate-600">Cost of Goods Sold (Inventory Outward)</TableCell>
              <TableCell className="text-right text-slate-600">₹{data.cogs.toFixed(2)}</TableCell>
            </TableRow>
            <TableRow className="border-b-2 border-slate-200">
              <TableCell className="pl-4 font-bold">Total Cost of Sales</TableCell>
              <TableCell className="text-right font-bold">₹{data.cogs.toFixed(2)}</TableCell>
            </TableRow>

            {/* Gross Profit Line */}
            <TableRow className="bg-blue-50/50">
              <TableCell className="pl-4 py-6 font-black text-lg text-slate-900">Gross Profit</TableCell>
              <TableCell className="text-right py-6 font-black text-lg text-slate-900">₹{data.grossProfit.toFixed(2)}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  );
}