// src/app/(dashboard)/settings/profile/page.tsx
'use client';

import { useEffect, useState, useTransition } from 'react';
import { getTenantProfile, updateTenantProfile } from '@/actions/tenant';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Store, Loader2, Save, FileText, Building2 } from 'lucide-react';
import { PageError } from '@/components/shared/PageError';

export default function TenantProfilePage() {
  const [isPending, startTransition] = useTransition();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    businessName: '',
    gstin: '',
    phone: '',
    email: '',
    address: '',
    dlNumber: '',
    bankDetails: ''
  });

  useEffect(() => {
    const fetchProfile = async () => {
      const res = await getTenantProfile();
      if (res.success && res.data) {
        setFormData({
          businessName: res.data.businessName || '',
          gstin: res.data.gstin || '',
          phone: res.data.phone || '',
          email: res.data.email || '',
          address: res.data.address || '',
          dlNumber: res.data.dlNumber || '',
          bankDetails: res.data.bankDetails || ''
        });
      } else {
        setError(res?.error || "Failed to fetch tenant profile.");
      }
      setIsLoading(false);
    };
    fetchProfile();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.businessName) return alert("Business Name is required.");

    startTransition(async () => {
      const res = await updateTenantProfile(formData);
      if (res.success) {
        alert("Profile updated successfully! This will now appear on your printed invoices.");
      } else {
        alert(res.error || "Failed to update profile.");
      }
    });
  };

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!formData || error) {
      return <PageError error={error || 'Failed to fetch tenant profile.'} />;
  }

  return (
    <div className="p-4 sm:p-8 max-w-4xl mx-auto space-y-8 bg-slate-50 min-h-screen">
      
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Shop Profile</h1>
        <p className="text-slate-500 mt-1">Manage your business details, GSTIN, and invoice header information.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        
        {/* Core Details Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-slate-900 px-6 py-4 flex items-center gap-2">
            <Store className="h-5 w-5 text-blue-400" />
            <h2 className="text-lg font-bold text-white">Core Details</h2>
          </div>
          <div className="p-6 grid sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700">Business Name *</label>
              <Input name="businessName" value={formData.businessName} onChange={handleChange} required placeholder="e.g. Apex Pharmacy" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700">GSTIN</label>
              <Input name="gstin" value={formData.gstin} onChange={handleChange} className="uppercase" placeholder="22AAAAA0000A1Z5" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700">Phone Number</label>
              <Input name="phone" value={formData.phone} onChange={handleChange} placeholder="+91 99999 99999" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700">Support Email</label>
              <Input name="email" type="email" value={formData.email} onChange={handleChange} placeholder="contact@shop.com" />
            </div>
            <div className="sm:col-span-2 space-y-2">
              <label className="text-sm font-bold text-slate-700">Full Address (Printed on Invoice)</label>
              <textarea 
                name="address" 
                value={formData.address} 
                onChange={handleChange} 
                className="w-full min-h-[100px] p-3 rounded-md border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all text-sm"
                placeholder="Shop No. 12, Main Market, City, State, Pincode"
              />
            </div>
          </div>
        </div>

        {/* Legal & Banking Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-slate-900 px-6 py-4 flex items-center gap-2">
            <Building2 className="h-5 w-5 text-green-400" />
            <h2 className="text-lg font-bold text-white">Legal & Banking Details</h2>
          </div>
          <div className="p-6 grid sm:grid-cols-2 gap-6">
            <div className="space-y-2 sm:col-span-2">
              <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                <FileText className="h-4 w-4" /> Drug License Number (Required for Pharmacy)
              </label>
              <Input name="dlNumber" value={formData.dlNumber} onChange={handleChange} placeholder="DL No. 12345/ABC" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <label className="text-sm font-bold text-slate-700">Bank Details for B2B Payments</label>
              <textarea 
                name="bankDetails" 
                value={formData.bankDetails} 
                onChange={handleChange} 
                className="w-full min-h-[100px] p-3 rounded-md border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all text-sm font-mono"
                placeholder="Bank Name: HDFC&#10;A/C No: 1234567890&#10;IFSC: HDFC0001234"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <Button type="submit" disabled={isPending} className="h-12 px-8 bg-blue-600 hover:bg-blue-700 text-base font-bold shadow-lg shadow-blue-600/20">
            {isPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Save className="mr-2 h-5 w-5" />}
            Save Profile
          </Button>
        </div>

      </form>
    </div>
  );
}