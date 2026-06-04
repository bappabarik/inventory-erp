'use client';

import { useState, useEffect, useTransition } from 'react';
import { getParties } from '@/actions/parties';
import { getProducts } from '@/actions/products';
import { processPurchaseInvoice } from '@/actions/purchases';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PackagePlus, Loader2, Table as TableIcon } from 'lucide-react';

export default function ReceiveStockPage() {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [productsList, setProductsList] = useState<any[]>([]);
  const [isPending, startTransition] = useTransition();

  const [headerData, setHeaderData] = useState({ partyId: 'cash', invoiceNumber: '' });
  
  // The Marg Grid State (Array of rows)
  const [gridItems, setGridItems] = useState([
    { productId: '', batchNumber: '', expiryDate: '', qty: '', freeQty: '0', rate: '', ptr: '', mrp: '' }
  ]);

  useEffect(() => {
    const loadData = async () => {
      const [partiesRes, productsRes] = await Promise.all([getParties('SUPPLIER'), getProducts()]);
      
      if (partiesRes.success && partiesRes.data) {
        setSuppliers(partiesRes.data);
      }
      
      if (productsRes.success && productsRes.data) {
        setProductsList(productsRes.data);
      }
    };
    loadData();
  }, []);

  const updateGridRow = (index: number, field: string, value: string) => {
    const newGrid = [...gridItems];
    newGrid[index] = { ...newGrid[index], [field]: value };
    setGridItems(newGrid);
  };

  const addRow = () => {
    setGridItems([...gridItems, { productId: '', batchNumber: '', expiryDate: '', qty: '', freeQty: '0', rate: '', ptr: '', mrp: '' }]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Filter out empty rows
    const validItems = gridItems.filter(item => item.productId !== '' && item.batchNumber !== '');
    if (validItems.length === 0) return alert("Enter at least one item.");

    startTransition(async () => {
      const res = await processPurchaseInvoice({
        partyId: headerData.partyId === 'cash' ? undefined : headerData.partyId,
        paymentMode: headerData.partyId === 'cash' ? 'CASH' : 'CREDIT',
        invoiceNumber: headerData.invoiceNumber,
        items: validItems.map(item => ({
          productId: item.productId,
          batchNumber: item.batchNumber,
          quantity: Number(item.qty) + Number(item.freeQty), // Stock = Paid Qty + Free Qty
          freeQuantity: Number(item.freeQty),
          purchaseRate: Number(item.rate),
          ptr: Number(item.ptr),
          mrp: Number(item.mrp),
          gstRate: 18, // Simplified for MVP
          expiryDate: item.expiryDate
        }))
      });

      if (res.success) {
        alert("Purchase processed successfully!");
        setGridItems([{ productId: '', batchNumber: '', expiryDate: '', qty: '', freeQty: '0', rate: '', ptr: '', mrp: '' }]);
      } else {
        alert("Transaction failed");
      }
    });
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 bg-slate-50 min-h-screen">
      <div className="flex items-center gap-3 border-b pb-4">
        <PackagePlus className="text-blue-600 h-8 w-8" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Purchase Entry (Marg Style)</h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* HEADER SECTION */}
        <div className="bg-white p-4 rounded-xl shadow-sm border flex gap-4">
          <div className="flex-1 space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase">Supplier Account</label>
            <Select value={headerData.partyId} onValueChange={(v) => setHeaderData({...headerData, partyId: v})}>
              <SelectTrigger className="font-semibold"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Walk-in / Cash Purchase</SelectItem>
                {suppliers.map(s => <SelectItem key={s.id} value={s.id}>{s.name} {s.dlNumber ? `(DL: ${s.dlNumber})` : ''}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="w-48 space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase">Supplier Bill No.</label>
            <Input required value={headerData.invoiceNumber} onChange={(e) => setHeaderData({...headerData, invoiceNumber: e.target.value})} className="font-bold" />
          </div>
        </div>

        {/* GRID SECTION */}
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <div className="bg-slate-900 px-4 py-2 flex items-center gap-2">
            <TableIcon className="h-4 w-4 text-white" />
            <h2 className="text-sm font-bold text-white">Item Grid</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100 text-slate-600 font-bold border-b">
                <tr>
                  <th className="p-2 w-64">Product</th>
                  <th className="p-2 w-32">Batch</th>
                  <th className="p-2 w-32">Exp (YYYY-MM-DD)</th>
                  <th className="p-2 w-20 text-right">Qty</th>
                  <th className="p-2 w-20 text-right">Free</th>
                  <th className="p-2 w-24 text-right">Rate</th>
                  <th className="p-2 w-24 text-right">PTR</th>
                  <th className="p-2 w-24 text-right">MRP</th>
                </tr>
              </thead>
              <tbody>
                {gridItems.map((item, idx) => (
                  <tr key={idx} className="border-b hover:bg-slate-50 focus-within:bg-blue-50">
                    <td className="p-2">
                      <select 
                        className="w-full p-1 border rounded bg-white" 
                        value={item.productId} 
                        onChange={(e) => updateGridRow(idx, 'productId', e.target.value)}
                        required
                      >
                        <option value="">-- Select Item --</option>
                        {productsList.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </td>
                    <td className="p-2"><Input required value={item.batchNumber} onChange={(e) => updateGridRow(idx, 'batchNumber', e.target.value)} className="h-8" /></td>
                    <td className="p-2"><Input required type="date" value={item.expiryDate} onChange={(e) => updateGridRow(idx, 'expiryDate', e.target.value)} className="h-8" /></td>
                    <td className="p-2"><Input required type="number" value={item.qty} onChange={(e) => updateGridRow(idx, 'qty', e.target.value)} className="h-8 text-right" /></td>
                    <td className="p-2"><Input type="number" value={item.freeQty} onChange={(e) => updateGridRow(idx, 'freeQty', e.target.value)} className="h-8 text-right" /></td>
                    <td className="p-2"><Input required type="number" step="0.01" value={item.rate} onChange={(e) => updateGridRow(idx, 'rate', e.target.value)} className="h-8 text-right" /></td>
                    <td className="p-2"><Input type="number" step="0.01" value={item.ptr} onChange={(e) => updateGridRow(idx, 'ptr', e.target.value)} className="h-8 text-right" /></td>
                    <td className="p-2"><Input required type="number" step="0.01" value={item.mrp} onChange={(e) => updateGridRow(idx, 'mrp', e.target.value)} className="h-8 text-right" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-2 bg-slate-50 border-t">
            <Button type="button" variant="outline" size="sm" onClick={addRow}>+ Add Another Row</Button>
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" className="w-64 h-12 bg-green-600 hover:bg-green-700 text-lg shadow-lg" disabled={isPending}>
            {isPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : 'Save Invoice (End)'}
          </Button>
        </div>
      </form>
    </div>
  );
}