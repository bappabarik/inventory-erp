// src/app/parties/page.tsx
'use client';

import { useState, useEffect, useTransition } from 'react';
import { createParty, getParties } from '@/actions/parties';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, UserPlus, Loader2, Phone } from 'lucide-react';

export default function PartiesPage() {
  const [partiesList, setPartiesList] = useState<any[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isPending, startTransition] = useTransition();

  const [formData, setFormData] = useState({
    type: 'CUSTOMER',
    name: '',
    phone: '',
    gstin: '',
  });

  const loadParties = async () => {
    setIsLoadingList(true);
    const res = await getParties();
    if (res.success && res.data) setPartiesList(res.data);
    setIsLoadingList(false);
  };

  useEffect(() => {
    loadParties();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createParty(formData as any);
      if (res.success) {
        setFormData({ type: 'CUSTOMER', name: '', phone: '', gstin: '' });
        loadParties(); // Refresh the table
      } else {
        alert("Failed to create party.");
      }
    });
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 bg-slate-50 min-h-screen">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Party Directory</h1>
          <p className="text-slate-500 mt-1">Manage your Customers and Suppliers.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: Add New Party Form */}
        <div className="bg-white p-6 rounded-xl shadow-sm border h-fit">
          <div className="flex items-center gap-2 mb-6 border-b pb-4">
            <UserPlus className="text-blue-600 h-5 w-5" />
            <h2 className="text-lg font-bold">Add New Party</h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Party Type</label>
              <Select 
                value={formData.type} 
                onValueChange={(val) => setFormData({...formData, type: val})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CUSTOMER">Customer</SelectItem>
                  <SelectItem value="SUPPLIER">Supplier</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Full Name / Business Name</label>
              <Input 
                required 
                placeholder="e.g., Apex Distributors" 
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Phone Number</label>
              <Input 
                placeholder="10-digit number" 
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">GSTIN (Optional)</label>
              <Input 
                placeholder="22AAAAA0000A1Z5" 
                value={formData.gstin}
                onChange={(e) => setFormData({...formData, gstin: e.target.value})}
                className="uppercase"
              />
            </div>

            <Button type="submit" className="w-full bg-slate-900" disabled={isPending}>
              {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Save Record'}
            </Button>
          </form>
        </div>

        {/* RIGHT COLUMN: Data Table */}
        <div className="md:col-span-2 bg-white rounded-xl shadow-sm border overflow-hidden">
          {isLoadingList ? (
            <div className="flex justify-center items-center h-64 text-slate-400">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>GSTIN</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {partiesList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-slate-500 py-10">
                      <Users className="h-10 w-10 mx-auto mb-3 text-slate-300" />
                      No parties found. Add your first customer or supplier.
                    </TableCell>
                  </TableRow>
                ) : (
                  partiesList.map((party) => (
                    <TableRow key={party.id}>
                      <TableCell>
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${party.type === 'CUSTOMER' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                          {party.type}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium">{party.name}</TableCell>
                      <TableCell className="text-slate-500 text-sm">
                        {party.phone && (
                          <div className="flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {party.phone}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-slate-500 uppercase">{party.gstin || '—'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </div>
  );
}