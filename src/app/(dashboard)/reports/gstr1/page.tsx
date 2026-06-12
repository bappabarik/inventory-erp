// src/app/reports/gstr1/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { generateGSTR1 } from '@/actions/gst';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Loader2, FileSpreadsheet, Download } from 'lucide-react';
import { PageError } from '@/components/shared/PageError';

export default function GSTR1Page() {
  const [data, setData] = useState<{ b2b: any[], b2c: any[] } | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'B2B' | 'B2C'>('B2B');

  useEffect(() => {
    const fetchReport = async () => {
      const res = await generateGSTR1();
      if (res.success && res.data) {
        setData(res.data);
      } else {
        setError(res?.error || "Failed to generate GSTR-1 report.");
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

  // Grand Totals Calculation
  const totalB2bTax = data.b2b.reduce((acc, curr) => acc + curr.cgst + curr.sgst, 0);
  const totalB2cTax = data.b2c.reduce((acc, curr) => acc + curr.cgst + curr.sgst, 0);

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 bg-slate-50 min-h-screen">
      
      {/* Header */}
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">GSTR-1 Report</h1>
          <p className="text-slate-500 mt-1">Details of outward supplies of goods or services.</p>
        </div>
        <div className="flex gap-4">
          <div className="bg-white px-4 py-2 rounded-lg border shadow-sm text-right">
            <p className="text-xs font-bold text-slate-500 uppercase">Total GST Collected</p>
            <p className="text-xl font-black text-blue-600">₹{(totalB2bTax + totalB2cTax).toFixed(2)}</p>
          </div>
          <button className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg font-medium hover:bg-slate-50 flex items-center gap-2" onClick={() => alert("In production, this generates the JSON file for the GST Portal.")}>
            <Download className="h-4 w-4" /> Export JSON
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-px">
        <button 
          className={`px-6 py-3 font-medium text-sm rounded-t-lg transition-colors ${activeTab === 'B2B' ? 'bg-white border-x border-t border-slate-200 text-blue-600' : 'text-slate-500 hover:bg-slate-100'}`}
          onClick={() => setActiveTab('B2B')}
        >
          B2B Invoices (4A, 4B, 4C, 6B, 6C)
        </button>
        <button 
          className={`px-6 py-3 font-medium text-sm rounded-t-lg transition-colors ${activeTab === 'B2C' ? 'bg-white border-x border-t border-slate-200 text-blue-600' : 'text-slate-500 hover:bg-slate-100'}`}
          onClick={() => setActiveTab('B2C')}
        >
          B2C Small Summary (7)
        </button>
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-b-xl rounded-tr-xl shadow-sm border overflow-hidden">
        
        {activeTab === 'B2B' && (
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead>Invoice ID</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Receiver Name</TableHead>
                <TableHead>GSTIN</TableHead>
                <TableHead className="text-right">Taxable Value</TableHead>
                <TableHead className="text-right">CGST</TableHead>
                <TableHead className="text-right">SGST</TableHead>
                <TableHead className="text-right">Total Invoice Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.b2b.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-slate-500 py-12">
                    <FileSpreadsheet className="h-10 w-10 mx-auto mb-3 text-slate-300" />
                    No B2B invoices generated yet. Add a GSTIN to a customer to see data here.
                  </TableCell>
                </TableRow>
              ) : (
                data.b2b.map((inv, idx) => (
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
        )}

        {activeTab === 'B2C' && (
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead>Rate of Tax (%)</TableHead>
                <TableHead className="text-right">Total Taxable Value</TableHead>
                <TableHead className="text-right">Integrated Tax</TableHead>
                <TableHead className="text-right">Central Tax (CGST)</TableHead>
                <TableHead className="text-right">State Tax (SGST)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.b2c.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-slate-500 py-12">
                    No B2C sales found.
                  </TableCell>
                </TableRow>
              ) : (
                data.b2c.map((row, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-bold">{row.rate}%</TableCell>
                    <TableCell className="text-right font-medium">₹{row.taxableValue.toFixed(2)}</TableCell>
                    <TableCell className="text-right text-slate-400">₹0.00</TableCell>
                    <TableCell className="text-right text-slate-600">₹{row.cgst.toFixed(2)}</TableCell>
                    <TableCell className="text-right text-slate-600">₹{row.sgst.toFixed(2)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}