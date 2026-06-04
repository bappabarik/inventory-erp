// src/app/invoices/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { getInvoiceHistory } from '@/actions/invoices';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Printer, FileText, Loader2 } from 'lucide-react';

type Invoice = {
  id: string;
  invoiceNumber: string;
  date: string;
  customerName: string | null;
  paymentMode: string;
  totalAmount: string | number;
};

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchInvoices = async () => {
      const res = await getInvoiceHistory();
      if (res.success && res.data) {
        setInvoices(res.data);
      }
      setIsLoading(false);
    };
    fetchInvoices();
  }, []);

  const handlePrint = (invoiceId: string) => {
    window.open(`/invoices/${invoiceId}/print`, '_blank');
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 bg-slate-50 min-h-screen">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Invoice History</h1>
          <p className="text-slate-500 mt-1">View and download past sales transactions.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center items-center h-64 text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Payment Mode</TableHead>
                <TableHead className="text-right">Total Amount</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-slate-500 py-12">
                    <FileText className="h-10 w-10 mx-auto mb-3 text-slate-300" />
                    No invoices generated yet. Go to the POS to make a sale.
                  </TableCell>
                </TableRow>
              ) : (
                invoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-bold text-slate-900">
                      {invoice.invoiceNumber}
                    </TableCell>
                    <TableCell className="font-medium text-slate-600">{invoice.date}</TableCell>
                    <TableCell>
                      {invoice.customerName ? (
                        <span className="font-medium">{invoice.customerName}</span>
                      ) : (
                        <span className="text-slate-400 italic">Walk-in Customer</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="text-xs font-bold uppercase tracking-wider bg-slate-100 text-slate-600 px-2 py-1 rounded">
                        {invoice.paymentMode}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-black text-green-600 text-lg">
                      ₹{Number(invoice.totalAmount).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="gap-2 border-blue-200 text-blue-700 hover:bg-blue-50"
                        onClick={() => handlePrint(invoice.id)}
                      >
                        <Printer className="h-4 w-4" />
                        Print Bill
                      </Button>
                    </TableCell>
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