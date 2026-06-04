// src/app/inventory/reorder/page.tsx
'use client';

import { useEffect, useState, useTransition } from 'react';
import { getLowStockAlerts, createPurchaseOrder } from '@/actions/procurement';
import { getParties } from '@/actions/parties';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, TrendingDown, ShoppingCart } from 'lucide-react';

type LowStockItem = {
  productId: string;
  name: string;
  reorderLevel: number;
  currentStock: number;
  orderQty: string;
  selected: boolean;
};

export default function ReorderPage() {
  const [items, setItems] = useState<LowStockItem[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  const loadData = async () => {
    setIsLoading(true);
    const [stockRes, supplierRes] = await Promise.all([getLowStockAlerts(), getParties('SUPPLIER')]);
    
    if (supplierRes.success && supplierRes.data) setSuppliers(supplierRes.data);
    if (stockRes.success && stockRes.data) {
      // Initialize state with default order quantities (aiming slightly above reorder level)
      setItems(stockRes.data.map((item: any) => ({
        ...item,
        orderQty: Math.max(10, item.reorderLevel * 2).toString(),
        selected: true // Auto-select all low stock items by default
      })));
    }
    setIsLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const handleUpdateItem = (index: number, field: string, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const handleGeneratePO = () => {
    const selectedItems = items.filter(i => i.selected && Number(i.orderQty) > 0);
    
    if (!selectedSupplier) return alert("Please select a Supplier for the PO.");
    if (selectedItems.length === 0) return alert("Select at least one item to order.");

    startTransition(async () => {
      const res = await createPurchaseOrder({
        supplierId: selectedSupplier,
        items: selectedItems.map(i => ({ productId: i.productId, quantity: Number(i.orderQty) }))
      });

      if (res.success) {
        alert(`Successfully generated ${res?.poNumber}!`);
        loadData(); // Refresh the list
        setSelectedSupplier('');
      } else {
        alert("Failed to generate Purchase Order.");
      }
    });
  };

  const selectedCount = items.filter(i => i.selected).length;

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 bg-slate-50 min-h-screen">
      
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Stock Reorder Engine</h1>
          <p className="text-slate-500 mt-1">Items that have fallen below their minimum safety threshold.</p>
        </div>
        
        <div className="flex gap-4 items-end">
          <div className="w-64 space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase">Select Supplier</label>
            <Select value={selectedSupplier} onValueChange={setSelectedSupplier}>
              <SelectTrigger className="bg-white"><SelectValue placeholder="Choose Supplier..." /></SelectTrigger>
              <SelectContent>
                {suppliers.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button 
            className="h-10 bg-blue-600 hover:bg-blue-700" 
            onClick={handleGeneratePO}
            disabled={isPending || selectedCount === 0}
          >
            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShoppingCart className="mr-2 h-4 w-4" />}
            Generate PO ({selectedCount} Items)
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center items-center h-64 text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-slate-900">
              <TableRow className="hover:bg-slate-900">
                <TableHead className="w-12 text-slate-300"></TableHead>
                <TableHead className="text-slate-300 font-bold">Product Name</TableHead>
                <TableHead className="text-right text-slate-300 font-bold">Current Stock</TableHead>
                <TableHead className="text-right text-slate-300 font-bold">Reorder Level</TableHead>
                <TableHead className="text-right text-slate-300 font-bold w-32">Order Qty</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-slate-500 py-12">
                    <TrendingDown className="h-10 w-10 mx-auto mb-3 text-slate-300" />
                    All stock levels are healthy! No reorders needed.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item, idx) => (
                  <TableRow key={item.productId} className={item.selected ? 'bg-blue-50/50' : ''}>
                    <TableCell>
                      <input 
                        type="checkbox" 
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer"
                        checked={item.selected}
                        onChange={(e) => handleUpdateItem(idx, 'selected', e.target.checked)}
                      />
                    </TableCell>
                    <TableCell className="font-bold text-slate-700">{item.name}</TableCell>
                    <TableCell className="text-right">
                      <span className="font-black text-red-600 bg-red-100 px-2 py-1 rounded text-lg">
                        {item.currentStock}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-medium text-slate-500">
                      Min: {item.reorderLevel}
                    </TableCell>
                    <TableCell>
                      <Input 
                        type="number" 
                        min="1"
                        value={item.orderQty}
                        onChange={(e) => handleUpdateItem(idx, 'orderQty', e.target.value)}
                        disabled={!item.selected}
                        className="text-right font-bold"
                      />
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