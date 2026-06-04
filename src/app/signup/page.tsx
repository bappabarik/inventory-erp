// src/app/signup/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { registerBusiness } from '@/actions/onboarding';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, Building2 } from 'lucide-react';
import Link from 'next/link';

export default function SignupPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    businessName: '',
    adminName: '',
    email: '',
    password: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // 1. Create the Tenant and User in the database
    const res = await registerBusiness(formData);

    if (!res.success) {
      setError(res.error || 'Registration failed. Please try again.');
      setIsLoading(false);
      return;
    }

    // 2. Automatically log them in using NextAuth
    const loginRes = await signIn('credentials', {
      email: formData.email,
      password: formData.password,
      redirect: false,
    });

    if (loginRes?.error) {
      setError('Account created, but auto-login failed. Please log in manually.');
      setIsLoading(false);
    } else {
      // 3. Teleport them to their brand new dashboard
      router.push('/dashboard');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md p-8 space-y-6 bg-white shadow-xl rounded-xl border">
        <div className="text-center flex flex-col items-center">
          <div className="bg-slate-900 p-3 rounded-full mb-4">
            <Building2 className="text-white h-6 w-6" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Create your Workspace</h1>
          <p className="text-sm text-slate-500 mt-2">Start managing your billing and inventory</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium leading-none">Business / Shop Name</label>
            <Input 
              type="text" 
              placeholder="e.g., Sunshine Pharmacy"
              value={formData.businessName}
              onChange={(e) => setFormData({...formData, businessName: e.target.value})}
              required 
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium leading-none">Your Full Name</label>
            <Input 
              type="text" 
              placeholder="Admin Name"
              value={formData.adminName}
              onChange={(e) => setFormData({...formData, adminName: e.target.value})}
              required 
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium leading-none">Email Address</label>
            <Input 
              type="email" 
              placeholder="admin@sunshine.com"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              required 
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium leading-none">Password</label>
            <Input 
              type="password" 
              placeholder="Create a strong password"
              value={formData.password}
              onChange={(e) => setFormData({...formData, password: e.target.value})}
              required 
              minLength={6}
            />
          </div>

          {error && <p className="text-sm text-red-500 font-medium">{error}</p>}

          <Button type="submit" className="w-full h-11 text-base mt-2" disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
            {isLoading ? 'Provisioning Database...' : 'Create Account'}
          </Button>
        </form>

        <div className="text-center mt-6">
          <p className="text-sm text-slate-600">
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-blue-600 hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}