// src/app/parties/payable/page.tsx
'use client';

import { useEffect, useState, useTransition } from 'react';
import { getPayableBalances } from '@/actions/parties';
import { processPaymentMade } from '@/actions/payments';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Building2, IndianRupee, Loader2, Phone, X } from 'lucide-react';

type PartyBalance = {
  partyId: string;
  name: string;
  phone: string | null;
  balance: number;
};

export default function AccountsPayablePage() {
  const [balances, setBalances] = useState<PartyBalance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  const [selectedParty, setSelectedParty] = useState<PartyBalance | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>('');

  const fetchBalances = async () => {
    setIsLoading(true);
    const res = await getPayableBalances();
    if (res.success && res.data) setBalances(res.data);
    setIsLoading(false);
  };

  useEffect(() => { fetchBalances(); }, []);

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParty || !paymentAmount) return;

    const amount = parseFloat(paymentAmount);
    if (amount <= 0 || amount > selectedParty.balance) {
      alert("Invalid amount.");
      return;
    }

    startTransition(async () => {
      const res = await processPaymentMade({
        partyId: selectedParty.partyId,
        amount: amount
      });

      if (res.success) {
        alert(`Successfully paid ₹${amount.toFixed(2)} to ${selectedParty.name}.`);
        setSelectedParty(null);
        setPaymentAmount('');
        fetchBalances(); 
      } else {
        alert("Failed to record payment.");
      }
    });
  };

  const totalOwed = balances.reduce((acc, curr) => acc + curr.balance, 0);

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 bg-slate-50 min-h-screen relative">
      
      {/* Payment Out Modal */}
      {selectedParty && (
        <div className="absolute inset-0 bg-slate-900/20 z-10 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white p-6 rounded-xl shadow-2xl w-full max-w-md border z-20">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">Pay Supplier</h2>
              <Button variant="ghost" size="icon" onClick={() => setSelectedParty(null)}>
                <X className="h-5 w-5 text-slate-500" />
              </Button>
            </div>
            
            <div className="bg-slate-50 p-4 rounded-lg mb-6 border">
              <p className="font-bold text-lg">{selectedParty.name}</p>
              <div className="flex justify-between mt-4 text-sm">
                <span className="text-slate-500">Current Balance Owed:</span>
                <span className="font-bold text-red-600">₹{selectedParty.balance.toFixed(2)}</span>
              </div>
            </div>

            <form onSubmit={handlePaymentSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Payment Amount (₹)</label>
                <Input 
                  type="number" step="0.01" required max={selectedParty.balance}
                  value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)}
                  className="text-lg h-12 mt-1" autoFocus
                />
              </div>
              <Button type="submit" className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-lg" disabled={isPending}>
                {isPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : 'Confirm Payment Out'}
              </Button>
            </form>
          </div>
        </div>
      )}

      {/* Main UI */}
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Accounts Payable</h1>
          <p className="text-slate-500 mt-1">Track outstanding balances owed to your suppliers.</p>
        </div>
        <div className="bg-red-50 text-red-800 px-6 py-3 rounded-lg border border-red-200 shadow-sm text-right">
          <p className="text-sm font-medium uppercase tracking-wider text-red-600 mb-1">Total Payables</p>
          <p className="text-3xl font-black">₹{totalOwed.toFixed(2)}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center items-center h-64 text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>Supplier Name</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead className="text-right">Amount Owed</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {balances.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-slate-500 py-12">
                    <Building2 className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                    <p className="text-lg font-medium text-slate-900">Zero Payables</p>
                    <p>You have no outstanding debts to suppliers.</p>
                  </TableCell>
                </TableRow>
              ) : (
                balances.map((party) => (
                  <TableRow key={party.partyId}>
                    <TableCell className="font-medium text-lg">{party.name}</TableCell>
                    <TableCell className="text-slate-500">
                      {party.phone ? (
                        <div className="flex items-center gap-2"><Phone className="h-4 w-4" /> {party.phone}</div>
                      ) : '—'}
                    </TableCell>
                    <TableCell className="text-right text-lg font-bold text-red-600">
                      ₹{party.balance.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="outline" 
                        className="border-blue-600 text-blue-700 hover:bg-blue-50"
                        onClick={() => { setSelectedParty(party); setPaymentAmount(party.balance.toFixed(2)); }}
                      >
                        <IndianRupee className="mr-2 h-4 w-4" /> Pay Supplier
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