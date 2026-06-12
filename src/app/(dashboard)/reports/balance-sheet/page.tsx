// src/app/reports/balance-sheet/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { getBalanceSheet } from '@/actions/reports';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Landmark, CheckCircle2 } from 'lucide-react';
import { PageError } from '@/components/shared/PageError';

type BalanceSheetData = {
  assets: { name: string; amount: number }[];
  liabilities: { name: string; amount: number }[];
  totalAssets: number;
  totalLiabilitiesAndEquity: number;
};

export default function BalanceSheetPage() {
  const [data, setData] = useState<BalanceSheetData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchReport = async () => {
      const res = await getBalanceSheet();
      if (res.success && res.data) {
        setData(res.data)
      } else {
        setError(res?.error || "Failed to fetch balance sheet data.");
      }
      setIsLoading(false);
    };
    fetchReport();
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

  // Math precision check
  const isBalanced = Math.abs(data.totalAssets - data.totalLiabilitiesAndEquity) < 0.01;

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 bg-slate-50 min-h-screen">
      
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Balance Sheet</h1>
          <p className="text-slate-500 mt-1">Snapshot of your business's financial position.</p>
        </div>
        
        {isBalanced && (
          <div className="px-4 py-2 rounded-lg border bg-green-50 border-green-200 text-green-800 shadow-sm flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" />
            <span className="font-bold">Accounting Equation Balanced</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* ASSETS COLUMN */}
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden flex flex-col">
          <div className="bg-slate-900 px-6 py-4 flex items-center gap-2">
            <Landmark className="h-5 w-5 text-slate-300" />
            <h2 className="text-lg font-bold text-white">Assets</h2>
          </div>
          <div className="flex-1">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead className="font-bold text-slate-700">Account</TableHead>
                  <TableHead className="text-right font-bold text-slate-700">Amount (₹)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.assets.length === 0 ? (
                  <TableRow><TableCell colSpan={2} className="text-center text-slate-500 py-8">No assets recorded.</TableCell></TableRow>
                ) : (
                  data.assets.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium text-slate-700">{item.name}</TableCell>
                      <TableCell className="text-right font-medium text-slate-900">{item.amount.toFixed(2)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          {/* Asset Total */}
          <div className="bg-blue-50/50 p-4 border-t-2 border-slate-300 flex justify-between items-center">
            <span className="font-black text-slate-700 uppercase tracking-wider">Total Assets</span>
            <span className="font-black text-xl text-blue-700 double-underline">₹{data.totalAssets.toFixed(2)}</span>
          </div>
        </div>

        {/* LIABILITIES & EQUITY COLUMN */}
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden flex flex-col">
          <div className="bg-slate-900 px-6 py-4 flex items-center gap-2">
            <Landmark className="h-5 w-5 text-slate-300" />
            <h2 className="text-lg font-bold text-white">Liabilities & Equity</h2>
          </div>
          <div className="flex-1">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead className="font-bold text-slate-700">Account</TableHead>
                  <TableHead className="text-right font-bold text-slate-700">Amount (₹)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.liabilities.length === 0 ? (
                  <TableRow><TableCell colSpan={2} className="text-center text-slate-500 py-8">No liabilities or equity recorded.</TableCell></TableRow>
                ) : (
                  data.liabilities.map((item, idx) => (
                    <TableRow key={idx} className={item.name.includes('Retained Earnings') ? 'bg-green-50/50' : ''}>
                      <TableCell className={`font-medium ${item.name.includes('Retained Earnings') ? 'text-green-700 font-bold' : 'text-slate-700'}`}>
                        {item.name}
                      </TableCell>
                      <TableCell className={`text-right font-medium ${item.name.includes('Retained Earnings') ? 'text-green-700 font-bold' : 'text-slate-900'}`}>
                        {item.amount.toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          {/* Liability Total */}
          <div className="bg-blue-50/50 p-4 border-t-2 border-slate-300 flex justify-between items-center">
            <span className="font-black text-slate-700 uppercase tracking-wider text-sm">Total Liabilities & Equity</span>
            <span className="font-black text-xl text-blue-700 double-underline">₹{data.totalLiabilitiesAndEquity.toFixed(2)}</span>
          </div>
        </div>

      </div>

      <style jsx>{`
        .double-underline {
          text-decoration: underline;
          text-decoration-style: double;
        }
      `}</style>
    </div>
  );
}