// src/app/reports/gstr2/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { generateGSTR2 } from '@/actions/gstr2';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, FileSpreadsheet, Download, ShieldCheck } from 'lucide-react';
import { PageError } from '@/components/shared/PageError';

export default function GSTR2Page() {
  const [data, setData] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchReport = async () => {
      const res = await generateGSTR2();
      if (res.success && res.data) {
        setData(res.data);
      } else {
        setError(res?.error || "Failed to generate GSTR-2 report.");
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
  
    if (data.length === 0 || error) {
        return <PageError error={error || 'Failed to fetch balance sheet data.'} />;
    }

  // Calculate Total Input Tax Credit (ITC)
  const totalITC = data.reduce((acc, curr) => acc + curr.cgst + curr.sgst, 0);

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 bg-slate-50 min-h-screen">
      
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">GSTR-2 Report (ITC)</h1>
          <p className="text-slate-500 mt-1">Details of inward supplies to claim Input Tax Credit.</p>
        </div>
        <div className="flex gap-4">
          <div className="bg-green-50 px-6 py-3 rounded-lg border border-green-200 shadow-sm text-right">
            <p className="text-xs font-bold text-green-700 uppercase flex items-center gap-1 justify-end">
              <ShieldCheck className="h-4 w-4" /> Eligible ITC
            </p>
            <p className="text-2xl font-black text-green-700">₹{totalITC.toFixed(2)}</p>
          </div>
          <button className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg font-medium hover:bg-slate-50 flex items-center gap-2">
            <Download className="h-4 w-4" /> Export JSON
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="bg-slate-900 px-6 py-3">
          <h2 className="text-sm font-bold text-white">B2B Inward Supplies (Registered Suppliers)</h2>
        </div>
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead>Invoice ID</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Supplier Name</TableHead>
              <TableHead>GSTIN</TableHead>
              <TableHead className="text-right">Taxable Value</TableHead>
              <TableHead className="text-right">CGST</TableHead>
              <TableHead className="text-right">SGST</TableHead>
              <TableHead className="text-right">Total Value</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-slate-500 py-12">
                  <FileSpreadsheet className="h-10 w-10 mx-auto mb-3 text-slate-300" />
                  No registered B2B purchases found. Make sure your Suppliers have a GSTIN.
                </TableCell>
              </TableRow>
            ) : (
              data.map((inv, idx) => (
                <TableRow key={idx}>
                  <TableCell className="font-mono text-xs">{inv.invoiceId.slice(0, 8).toUpperCase()}</TableCell>
                  <TableCell>{inv.date}</TableCell>
                  <TableCell className="font-medium">{inv.partyName}</TableCell>
                  <TableCell className="font-mono text-xs uppercase text-blue-600">{inv.gstin}</TableCell>
                  <TableCell className="text-right font-medium">₹{inv.taxableValue.toFixed(2)}</TableCell>
                  <TableCell className="text-right text-slate-500">₹{inv.cgst.toFixed(2)}</TableCell>
                  <TableCell className="text-right text-slate-500">₹{inv.sgst.toFixed(2)}</TableCell>
                  <TableCell className="text-right font-bold text-slate-900">₹{inv.total.toFixed(2)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}