// src/app/pos/page.tsx
'use client';

import React, { useEffect, useRef, useState, useTransition } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addToCart, updateQuantity, removeFromCart, clearCart } from '@/store/posSlice';
import { RootState } from '@/store';
import { processSalesInvoice } from '@/actions/sales';
import { searchProductForPOS } from '@/actions/pos';
import { getParties } from '@/actions/parties';
import { Trash2, ShoppingCart, Loader2, Search, User, Printer } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRouter } from 'next/navigation'; // <-- NEW IMPORT

export default function POSPage() {
  const dispatch = useDispatch();
  const cart = useSelector((state: RootState) => state.pos.cart);
  const [isPending, startTransition] = useTransition();
  const router = useRouter(); // <-- INITIALIZE ROUTER
  
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const [customers, setCustomers] = useState<any[]>([]);
  const [selectedPartyId, setSelectedPartyId] = useState<string>('walk-in');
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'CREDIT'>('CASH');

  useEffect(() => {
    const loadCustomers = async () => {
      const res = await getParties('CUSTOMER');
      if (res.success && res.data) setCustomers(res.data);
    };
    loadCustomers();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'F8') {
        e.preventDefault();
        if (cart.length > 0) handleCheckout();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart, paymentMode, selectedPartyId]);

  const handleBarcodeEnter = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim() !== '') {
      e.preventDefault();
      setIsSearching(true);
      const res = await searchProductForPOS(searchQuery);

      if (res.success && res.item) {
        dispatch(addToCart({
          productId: res.item.productId,
          batchId: res.item.batchId,
          name: res.item.name,
          batchNumber: res.item.batchNumber,
          mrp: Number(res.item.mrp),
          salePrice: Number(res.item.salePrice),
          gstRate: Number(res.item.gstRate),
          expiryDate: res.item.expiryDate
        }));
        setSearchQuery(''); 
      } else {
        alert(res.error || "Item not found");
      }
      setIsSearching(false);
    }
  };

  const handleCheckout = () => {
    if (paymentMode === 'CREDIT' && selectedPartyId === 'walk-in') {
      alert("Please select a Customer for credit sales.");
      return;
    }

    startTransition(async () => {
      const payload = {
        cart: cart,
        paymentMode: paymentMode,
        partyId: selectedPartyId === 'walk-in' ? undefined : selectedPartyId,
      };

      const result = await processSalesInvoice(payload);

      if (result?.success && result.invoiceId) {
        // Clear the cart for the next customer
        dispatch(clearCart());
        setSelectedPartyId('walk-in');
        setPaymentMode('CASH');
        
        // REDIRECT DIRECTLY TO THE PRINT PAGE
        router.push(`/invoices/${result.invoiceId}/print`);
      } else {
        alert(result?.error || 'Transaction failed. Database rolled back.');
      }
    });
  };

  const totalAmount = cart.reduce((acc, item) => acc + (item.salePrice * item.quantity), 0);
  const totalTax = cart.reduce((acc, item) => acc + ((item.salePrice * item.quantity) * (item.gstRate / 100)), 0);
  const grandTotal = totalAmount + totalTax;

  return (
    <div className="flex h-screen bg-slate-50">
      {/* LEFT PANEL: Cart & Input */}
      <div className="flex flex-col flex-1 p-6 border-r">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold tracking-tight">Billing Dashboard</h1>
          <div className="text-sm text-slate-500">Press <kbd className="px-2 py-1 bg-slate-200 rounded">F2</kbd> to search</div>
        </div>

        <div className="mb-6 relative">
          <Input 
            ref={searchInputRef}
            autoFocus
            className="h-14 text-lg pl-12"
            placeholder="Scan Barcode or Type Product Name (Press Enter)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleBarcodeEnter}
            disabled={isSearching}
          />
          <div className="absolute left-4 top-4 text-slate-400">
            {isSearching ? <Loader2 className="h-6 w-6 animate-spin" /> : <Search className="h-6 w-6" />}
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-white rounded-lg border shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead className="w-25">Qty</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cart.map((item) => (
                <TableRow key={item.batchId}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell className="text-slate-500 text-sm">{item.batchNumber}</TableCell>
                  <TableCell>
                    <Input 
                      type="number" 
                      className="w-20"
                      value={item.quantity}
                      onChange={(e) => dispatch(updateQuantity({ batchId: item.batchId, quantity: parseInt(e.target.value) || 1 }))}
                    />
                  </TableCell>
                  <TableCell className="text-right">₹{item.salePrice.toFixed(2)}</TableCell>
                  <TableCell className="text-right font-bold">
                    ₹{((item.salePrice * item.quantity) * (1 + item.gstRate/100)).toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" onClick={() => dispatch(removeFromCart(item.batchId))}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          
          {cart.length === 0 && (
            <div className="flex flex-col items-center justify-center h-40 text-slate-400">
              <ShoppingCart className="h-8 w-8 mb-2" />
              <p>Cart is empty. Scan an item to begin.</p>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PANEL: Checkout & Totals */}
      <div className="w-87.5 bg-white p-6 flex flex-col shadow-lg z-10">
        <h2 className="text-lg font-semibold mb-6 border-b pb-4">Invoice Details</h2>
        
        <div className="space-y-4 mb-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
              <User className="h-4 w-4" /> Select Customer
            </label>
            <Select value={selectedPartyId} onValueChange={setSelectedPartyId}>
              <SelectTrigger>
                <SelectValue placeholder="Walk-in Customer" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="walk-in">Walk-in Customer</SelectItem>
                {customers.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Payment Mode</label>
            <div className="grid grid-cols-2 gap-2">
              <Button 
                variant={paymentMode === 'CASH' ? 'default' : 'outline'} 
                className={paymentMode === 'CASH' ? 'bg-slate-900' : ''}
                onClick={() => setPaymentMode('CASH')}
              >
                Cash
              </Button>
              <Button 
                variant={paymentMode === 'CREDIT' ? 'default' : 'outline'}
                className={paymentMode === 'CREDIT' ? 'bg-orange-600 hover:bg-orange-700' : ''}
                onClick={() => setPaymentMode('CREDIT')}
              >
                Udhaar
              </Button>
            </div>
          </div>
        </div>

        <div className="space-y-4 flex-1 border-t pt-4">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>₹{totalAmount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>GST Amount</span>
            <span>₹{totalTax.toFixed(2)}</span>
          </div>
        </div>

        <div className="mt-auto">
          <div className="flex justify-between items-end mb-6 border-t pt-4">
            <span className="text-xl font-bold">Grand Total</span>
            <span className="text-3xl font-black text-green-600">₹{grandTotal.toFixed(2)}</span>
          </div>
          
          <Button 
            className="w-full h-14 text-lg shadow-green-500/20 bg-green-600 hover:bg-green-700" 
            onClick={handleCheckout}
            disabled={cart.length === 0 || isPending}
          >
            {isPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Printer className="mr-2 h-5 w-5" />}
            {isPending ? 'Generating Bill...' : 'Print Bill (F8)'}
          </Button>
        </div>
      </div>
    </div>
  );
}