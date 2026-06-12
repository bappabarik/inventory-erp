// src/components/shared/PageError.tsx
import Link from 'next/link';
import { ShieldAlert, ServerCrash, LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PageErrorProps {
  error: string;
}

export function PageError({ error }: PageErrorProps) {
  // 1. UNAUTHORIZED (No Session / Missing Tenant)
  if (error.includes('Unauthorized')) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] p-8 bg-slate-50 text-center">
        <div className="h-24 w-24 bg-slate-200 rounded-full flex items-center justify-center mb-6 border-8 border-slate-100">
          <LockKeyhole className="h-10 w-10 text-slate-600" />
        </div>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-3">Session Expired</h1>
        <p className="text-slate-500 max-w-md mb-8">Your secure session has ended or is unauthorized. Please log in again.</p>
        <Link href="/login">
          <Button className="px-6 py-3 h-12 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/20">
            Return to Login
          </Button>
        </Link>
      </div>
    );
  }

  // 2. ACCESS DENIED (RBAC Violation - Cashier trying to view P&L)
  if (error.includes('Access Denied')) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] p-8 bg-slate-50 text-center">
        <div className="h-24 w-24 bg-red-100 rounded-full flex items-center justify-center mb-6 border-8 border-red-50">
          <ShieldAlert className="h-10 w-10 text-red-600" />
        </div>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-3">Security Violation</h1>
        <p className="text-slate-500 max-w-md mb-8">{error}</p>
        <Link href="/dashboard">
          <Button className="px-6 py-3 h-12 bg-slate-900 text-white rounded-lg font-bold hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/20">
            Return to Dashboard
          </Button>
        </Link>
      </div>
    );
  }

  // 3. SYSTEM/DATABASE ERROR (The Catch Block)
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] p-8 bg-slate-50 text-center">
      <div className="h-24 w-24 bg-orange-100 rounded-full flex items-center justify-center mb-6 border-8 border-orange-50">
        <ServerCrash className="h-10 w-10 text-orange-600" />
      </div>
      <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-3">System Error</h1>
      <p className="text-slate-500 max-w-md mb-8">We couldn't process this request. {error}</p>
      <Button 
        onClick={() => window.location.reload()} 
        className="px-6 py-3 h-12 bg-slate-900 text-white rounded-lg font-bold hover:bg-slate-800 transition-colors"
      >
        Reload & Try Again
      </Button>
    </div>
  );
}