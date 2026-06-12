// src/app/reports/trial-balance/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { getTrialBalance } from '@/actions/reports';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Scale, CheckCircle2, AlertCircle } from 'lucide-react';
import { PageError } from '@/components/shared/PageError';

type AccountBalance = {
  accountId: string;
  accountName: string;
  accountType: string;
  debitBalance: number;
  creditBalance: number;
};

export default function TrialBalancePage() {
  const [balances, setBalances] = useState<AccountBalance[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchReport = async () => {
      const res = await getTrialBalance();
      if (res.success && res.data) {
        // Sort by Account Type for standard accounting presentation
        const sorted = res.data.sort((a, b) => a.accountType.localeCompare(b.accountType));
        setBalances(sorted);
      } else {
        setError(res?.error || "Failed to fetch trial balance data.");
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
  
    if (balances.length === 0 || error) {
        return <PageError error={error || 'Failed to fetch balance sheet data.'} />;
    }

  // Calculate Grand Totals
  const totalDebits = balances.reduce((sum, acc) => sum + acc.debitBalance, 0);
  const totalCredits = balances.reduce((sum, acc) => sum + acc.creditBalance, 0);
  
  // Math precision check (to handle tiny floating point differences)
  const isBalanced = Math.abs(totalDebits - totalCredits) < 0.01;

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 bg-slate-50 min-h-screen">
      
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Trial Balance</h1>
          <p className="text-slate-500 mt-1">Verification of debit and credit mathematical equality.</p>
        </div>
        
        {/* Status Badge */}
        <div className={`px-4 py-2 rounded-lg border shadow-sm flex items-center gap-2 ${isBalanced ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
          {isBalanced ? <CheckCircle2 className="h-5 w-5 text-green-600" /> : <AlertCircle className="h-5 w-5 text-red-600" />}
          <span className="font-bold">{isBalanced ? 'Books are Balanced' : 'Out of Balance'}</span>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="bg-slate-900 px-6 py-4 flex items-center gap-2">
          <Scale className="h-5 w-5 text-slate-300" />
          <h2 className="text-lg font-bold text-white">Statement of Balances</h2>
        </div>
        
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead className="w-1/2 font-bold text-slate-700">Ledger Account</TableHead>
              <TableHead className="font-bold text-slate-700">Account Type</TableHead>
              <TableHead className="text-right font-bold text-slate-700">Debit (₹)</TableHead>
              <TableHead className="text-right font-bold text-slate-700">Credit (₹)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {balances.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-slate-500 py-12">
                  No financial data found.
                </TableCell>
              </TableRow>
            ) : (
              balances.map((acc) => (
                <TableRow key={acc.accountId}>
                  <TableCell className="font-medium">{acc.accountName}</TableCell>
                  <TableCell>
                    <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs font-semibold">
                      {acc.accountType}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-medium text-slate-900">
                    {acc.debitBalance > 0 ? acc.debitBalance.toFixed(2) : '-'}
                  </TableCell>
                  <TableCell className="text-right font-medium text-slate-900">
                    {acc.creditBalance > 0 ? acc.creditBalance.toFixed(2) : '-'}
                  </TableCell>
                </TableRow>
              ))
            )}
            
            {/* Grand Total Footer Row */}
            <TableRow className="bg-slate-50 border-t-2 border-slate-300">
              <TableCell colSpan={2} className="font-black text-right uppercase text-slate-700 py-6">
                Grand Total
              </TableCell>
              <TableCell className="text-right font-black text-lg py-6 text-slate-900 double-underline">
                ₹{totalDebits.toFixed(2)}
              </TableCell>
              <TableCell className="text-right font-black text-lg py-6 text-slate-900 double-underline">
                ₹{totalCredits.toFixed(2)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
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