// src/app/settings/products/page.tsx
'use client';

import { useState, useTransition } from 'react';
import { createProduct } from '@/actions/master-data';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, PlusCircle } from 'lucide-react';

export default function AddProductPage() {
  const [isPending, startTransition] = useTransition();
  const [formData, setFormData] = useState({ name: '', hsnCode: '', gstRate: '18' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createProduct({
        name: formData.name,
        hsnCode: formData.hsnCode,
        gstRate: Number(formData.gstRate)
      });
      
      if (res.success) {
        alert("Product added successfully!");
        setFormData({ name: '', hsnCode: '', gstRate: '18' });
      } else {
        alert("Error adding product.");
      }
    });
  };

  return (
    <div className="max-w-2xl mx-auto p-6 mt-10 bg-white rounded-xl shadow-sm border">
      <div className="flex items-center gap-2 mb-6 border-b pb-4">
        <PlusCircle className="text-blue-600" />
        <h1 className="text-xl font-bold">Add Master Product</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <label className="text-sm font-medium">Product Name</label>
          <Input 
            required 
            placeholder="e.g., Paracetamol 500mg" 
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">HSN Code</label>
            <Input 
              required 
              placeholder="e.g., 3004" 
              value={formData.hsnCode}
              onChange={(e) => setFormData({...formData, hsnCode: e.target.value})}
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium">GST Rate (%)</label>
            <Select 
              value={formData.gstRate} 
              onValueChange={(val) => setFormData({...formData, gstRate: val})}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select Tax Rate" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">0% (Exempt)</SelectItem>
                <SelectItem value="5">5%</SelectItem>
                <SelectItem value="12">12%</SelectItem>
                <SelectItem value="18">18%</SelectItem>
                <SelectItem value="28">28%</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Save Product'}
        </Button>
      </form>
    </div>
  );
}