// src/app/invoices/[id]/print/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getInvoiceById } from '@/actions/invoices';
import { getTenantProfile } from '@/actions/tenant'; // <-- NEW IMPORT
import { Button } from '@/components/ui/button';
import { Printer, X, Loader2 } from 'lucide-react';

export default function PrintInvoicePage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [invoice, setInvoice] = useState<any>(null);
  const [tenant, setTenant] = useState<any>(null); // <-- NEW STATE

  useEffect(() => {
    const fetchData = async () => {
      // Fetch both the invoice and the shop profile at the same time
      const [invRes, tenantRes] = await Promise.all([
        getInvoiceById(id),
        getTenantProfile()
      ]);
      
      if (invRes.success) setInvoice(invRes.invoice);
      if (tenantRes.success) setTenant(tenantRes.data);
    };
    fetchData();
  }, [id]);

  // Wait until BOTH the invoice and the tenant data are loaded
  if (!invoice || !tenant) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin h-8 w-8 text-slate-400" /></div>;
  }

  // Calculate Totals using the database fields
  const grandTotal = invoice.items.reduce((acc: number, item: any) => acc + Number(item.lineTotal), 0);
  
  // Back-calculate tax from the inclusive line totals
  const totalTax = invoice.items.reduce((acc: number, item: any) => {
    const inclusive = Number(item.lineTotal);
    const rate = Number(item.gstRate);
    const tax = inclusive - (inclusive / (1 + (rate / 100)));
    return acc + tax;
  }, 0);
  
  const subtotal = grandTotal - totalTax;

  return (
    <div className="min-h-screen bg-slate-200 py-8 print:bg-white print:py-0">
      
      {/* ACTION BAR: Visible on screen, hidden on print (print:hidden) */}
      <div className="max-w-3xl mx-auto mb-6 flex justify-between items-center print:hidden px-4">
        <Button variant="outline" onClick={() => window.close()} className="bg-white">
            <X className="mr-2 h-4 w-4" /> Close Tab
        </Button>
        <Button onClick={() => window.print()} className="bg-blue-600 hover:bg-blue-700">
          <Printer className="mr-2 h-4 w-4" /> Print / Save as PDF
        </Button>
      </div>

      {/* THE A4 INVOICE SHEET */}
      <div className="max-w-3xl mx-auto bg-white p-10 shadow-lg print:shadow-none print:p-0">
        
        {/* Header */}
        <div className="flex justify-between items-start border-b pb-6 mb-6">
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">TAX INVOICE</h1>
            <p className="text-sm text-slate-500 mt-1">Invoice Ref: {invoice.id.split('-')[0].toUpperCase()}</p>
            <p className="text-sm text-slate-500">Date: {invoice.date}</p>
          </div>
          
          {/* DYNAMIC TENANT DETAILS */}
          <div className="text-right">
            <h2 className="text-xl font-bold text-slate-900">{tenant.businessName || 'Your Shop Name'}</h2>
            
            {tenant.address && (
              <p className="text-sm text-slate-600 whitespace-pre-wrap mt-1">{tenant.address}</p>
            )}
            
            <div className="mt-2 space-y-0.5">
              {tenant.gstin && <p className="text-sm text-slate-500">GSTIN: <span className="font-semibold text-slate-700">{tenant.gstin}</span></p>}
              {tenant.dlNumber && <p className="text-sm text-slate-500">D.L. No: <span className="font-semibold text-slate-700">{tenant.dlNumber}</span></p>}
              {tenant.phone && <p className="text-sm text-slate-500">Ph: {tenant.phone}</p>}
              {tenant.email && <p className="text-sm text-slate-500">{tenant.email}</p>}
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <table className="w-full text-sm text-left mb-8">
          <thead className="bg-slate-50 text-slate-700 font-bold border-y">
            <tr>
              <th className="py-3 px-2">Item Description</th>
              <th className="py-3 px-2 text-right">Qty</th>
              <th className="py-3 px-2 text-right">Rate</th>
              <th className="py-3 px-2 text-right">GST %</th>
              <th className="py-3 px-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y text-slate-600">
            {invoice.items.map((item: any, idx: number) => (
              <tr key={idx}>
                <td className="py-3 px-2">
                  <div className="font-bold text-slate-900">{item.name}</div>
                  <div className="text-xs text-slate-500">Batch: {item.batchNumber}</div>
                </td>
                <td className="py-3 px-2 text-right font-medium">{Number(item.quantity)}</td>
                <td className="py-3 px-2 text-right">₹{Number(item.price).toFixed(2)}</td>
                <td className="py-3 px-2 text-right">{item.gstRate}%</td>
                <td className="py-3 px-2 text-right font-bold text-slate-900">
                  ₹{Number(item.lineTotal).toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Financial Summary */}
        <div className="flex justify-end border-t pt-4">
          <div className="w-64 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Total GST:</span>
              <span>₹{totalTax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-lg font-black text-slate-900 border-t border-slate-300 pt-2 mt-2">
              <span>Grand Total:</span>
              <span>₹{grandTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Dynamic Bank Details & Footer */}
        <div className="mt-12 pt-8 border-t flex flex-col sm:flex-row justify-between text-xs text-slate-500">
          <div className="mb-4 sm:mb-0 max-w-[50%]">
            {tenant.bankDetails && (
              <>
                <p className="font-bold text-slate-700 mb-1">Bank Details (For NEFT/RTGS):</p>
                <p className="whitespace-pre-wrap font-mono">{tenant.bankDetails}</p>
              </>
            )}
          </div>
          <div className="text-right">
            <p className="font-bold text-slate-700">Thank you for your business!</p>
            <p className="mt-1">This is a computer-generated invoice.</p>
          </div>
        </div>

      </div>
    </div>
  );
}