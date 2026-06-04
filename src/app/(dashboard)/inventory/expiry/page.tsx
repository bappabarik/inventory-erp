// src/app/inventory/expiry/page.tsx
'use client';

import { useEffect, useState, useTransition } from 'react';
import { getExpiringStock, processWriteOff } from '@/actions/expiry';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertTriangle, Trash2, Loader2, CalendarX, X } from 'lucide-react';

export default function ExpiryDashboardPage() {
  const [stock, setStock] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  // Modal State
  const [selectedBatch, setSelectedBatch] = useState<any | null>(null);
  const [writeOffQty, setWriteOffQty] = useState<string>('');

  const loadStock = async () => {
    setIsLoading(true);
    const res = await getExpiringStock();
    if (res.success && res.data) setStock(res.data);
    setIsLoading(false);
  };

  useEffect(() => { loadStock(); }, []);

  const handleWriteOff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatch || !writeOffQty) return;

    const qty = parseInt(writeOffQty);
    if (qty <= 0 || qty > selectedBatch.stock) {
      alert("Invalid quantity.");
      return;
    }

    startTransition(async () => {
      const res = await processWriteOff({
        batchId: selectedBatch.batchId,
        quantity: qty,
        mrp: Number(selectedBatch.mrp)
      });

      if (res.success) {
        alert("Stock successfully written off. Ledger updated.");
        setSelectedBatch(null);
        setWriteOffQty('');
        loadStock(); // Refresh list
      } else {
        alert("Failed to write off stock.");
      }
    });
  };

  // Helper to calculate days left and status colors
  const getExpiryStatus = (expiryDate: string) => {
    const daysLeft = Math.ceil((new Date(expiryDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24));
    
    if (daysLeft < 0) return { label: 'Expired', color: 'bg-red-100 text-red-800', days: daysLeft };
    if (daysLeft <= 30) return { label: 'Critical (< 30d)', color: 'bg-orange-100 text-orange-800', days: daysLeft };
    return { label: 'Warning (< 90d)', color: 'bg-yellow-100 text-yellow-800', days: daysLeft };
  };

  const totalAtRisk = stock.reduce((acc, curr) => acc + (curr.stock * (curr.mrp * 0.7)), 0);

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 bg-slate-50 min-h-screen relative">
      
      {/* Write-Off Modal */}
      {selectedBatch && (
        <div className="absolute inset-0 bg-slate-900/20 z-10 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white p-6 rounded-xl shadow-2xl w-full max-w-md border z-20">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-red-600 flex items-center gap-2">
                <Trash2 className="h-5 w-5" /> Write Off Stock
              </h2>
              <Button variant="ghost" size="icon" onClick={() => setSelectedBatch(null)}>
                <X className="h-5 w-5 text-slate-500" />
              </Button>
            </div>
            
            <div className="bg-slate-50 p-4 rounded-lg mb-6 border">
              <p className="font-bold text-lg">{selectedBatch.name}</p>
              <div className="flex justify-between mt-2 text-sm text-slate-500">
                <span>Batch: {selectedBatch.batchNumber}</span>
                <span>In Stock: <strong className="text-slate-900">{selectedBatch.stock}</strong></span>
              </div>
            </div>

            <form onSubmit={handleWriteOff} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Quantity to Discard</label>
                <Input 
                  type="number" required max={selectedBatch.stock}
                  value={writeOffQty} onChange={(e) => setWriteOffQty(e.target.value)}
                  className="text-lg h-12 mt-1" autoFocus
                />
              </div>
              <Button type="submit" variant="destructive" className="w-full h-12 text-lg" disabled={isPending}>
                {isPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : 'Confirm Write-Off'}
              </Button>
            </form>
          </div>
        </div>
      )}

      {/* Main Dashboard */}
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Expiry Management</h1>
          <p className="text-slate-500 mt-1">Track goods nearing expiration and manage write-offs.</p>
        </div>
        <div className="bg-red-50 text-red-800 px-6 py-3 rounded-lg border border-red-200 shadow-sm text-right">
          <p className="text-sm font-medium uppercase tracking-wider text-red-600 mb-1">Value at Risk</p>
          <p className="text-3xl font-black">₹{totalAtRisk.toFixed(2)}</p>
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
                <TableHead>Product & Batch</TableHead>
                <TableHead>Expiry Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Current Stock</TableHead>
                <TableHead className="text-right">Est. Loss</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stock.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-slate-500 py-12">
                    <CalendarX className="h-10 w-10 mx-auto mb-3 text-slate-300" />
                    All stock is healthy. Nothing expires in the next 90 days.
                  </TableCell>
                </TableRow>
              ) : (
                stock.map((item) => {
                  const status = getExpiryStatus(item.expiryDate);
                  return (
                    <TableRow key={item.batchId}>
                      <TableCell>
                        <div className="font-medium">{item.name}</div>
                        <div className="text-xs text-slate-500 font-mono mt-1">Batch: {item.batchNumber}</div>
                      </TableCell>
                      <TableCell className="font-medium">{item.expiryDate}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded text-xs font-bold ${status.color}`}>
                          {status.label}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-bold text-slate-900">{item.stock}</TableCell>
                      <TableCell className="text-right text-slate-600">
                        ₹{(item.stock * (item.mrp * 0.7)).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => { setSelectedBatch(item); setWriteOffQty(item.stock.toString()); }}
                        >
                          <AlertTriangle className="mr-2 h-4 w-4" /> Write Off
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}