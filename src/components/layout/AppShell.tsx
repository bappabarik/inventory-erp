// src/components/layout/AppShell.tsx
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, ShoppingCart, PackagePlus, Settings, LogOut, 
  FileText, Users, BookOpen, LineChart, FileSpreadsheet, 
  AlertTriangle, Wallet, BookText, Scale, Landmark, CreditCard, Menu, X 
} from 'lucide-react';
import { signOut } from 'next-auth/react';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Close the mobile sheet automatically when the route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Hide navigation entirely on the landing page, auth screens, and print templates
  const isAuthPage = pathname === '/login' || pathname === '/signup';
  const isLandingPage = pathname === '/';
  const isPrintPage = pathname.includes('/print');

  if (isAuthPage || isPrintPage || isLandingPage) {
    return <>{children}</>;
  }

  // Structuring navigation items into logical operational domains
  const navSections = [
    {
      title: 'Core Billing',
      items: [
        { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { name: 'Point of Sale', href: '/pos', icon: ShoppingCart },
        { name: 'Invoices', href: '/invoices', icon: FileText },
      ]
    },
    {
      title: 'Inventory & Logistics',
      items: [
        { name: 'Receive Stock', href: '/inventory/receive', icon: PackagePlus },
        { name: 'Expiry Tracking', href: '/inventory/expiry', icon: AlertTriangle },
        { name: 'Stock Reorder (PO)', href: '/inventory/reorder', icon: ShoppingCart },
        { name: 'Products', href: '/settings/products', icon: Settings },
      ]
    },
    {
      title: 'Ledgers & Credit',
      items: [
        { name: 'Directory (Parties)', href: '/parties', icon: Users },
        { name: 'Udhaar Ledger', href: '/parties/ledger', icon: BookOpen },
        { name: 'Payables (AP)', href: '/parties/payable', icon: Wallet },
        { name: 'General Ledger', href: '/reports/ledger', icon: BookText },
      ]
    },
    {
      title: 'Financial Statements',
      items: [
        { name: 'P&L Report', href: '/reports/pnl', icon: LineChart },
        { name: 'Trial Balance', href: '/reports/trial-balance', icon: Scale },
        { name: 'Balance Sheet', href: '/reports/balance-sheet', icon: Landmark },
      ]
    },
    {
      title: 'Tax Compliance',
      items: [
        { name: 'GSTR-1 Report', href: '/reports/gstr1', icon: FileSpreadsheet },
        { name: 'GSTR-2 Report (ITC)', href: '/reports/gstr2', icon: FileSpreadsheet },
      ]
    },
    {
      title: 'Subscription Management',
      items: [
        { name: 'Billing & Plan', href: '/settings/billing', icon: CreditCard },
      ]
    }
  ];

  // Reusable Nav rendering block for consistency across desktop & mobile views
  const NavigationContent = () => (
    <div className="flex flex-col h-full bg-slate-900 text-slate-400 border-r border-slate-800">
      <div className="p-6 shrink-0 flex items-center justify-between border-b border-slate-800/60 bg-slate-950/20">
        <div>
          <h2 className="text-lg font-black text-white tracking-tight flex items-center gap-2">
            <span className="h-6 w-6 rounded bg-blue-600 flex items-center justify-center text-xs text-white shadow-sm shadow-blue-500/30">E</span>
            Cloud ERP Pro
          </h2>
          <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">SaaS Workspace</p>
        </div>
      </div>
      
      {/* Navigation Groups wrapper */}
      <nav className="flex-1 px-4 py-6 space-y-7 overflow-y-auto custom-scrollbar">
        {navSections.map((section) => (
          <div key={section.title} className="space-y-1.5">
            <h3 className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              {section.title}
            </h3>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                // Ensure active highlights catch accurate root route prefixes cleanly
                const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-xs font-semibold group ${
                      isActive 
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10' 
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
                    }`}
                  >
                    <item.icon className={`h-4 w-4 shrink-0 transition-colors ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-300'}`} />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Profile/System Control Footers */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/20 shrink-0">
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg hover:bg-red-950/20 text-slate-400 hover:text-red-400 border border-transparent hover:border-red-900/30 transition-all text-xs font-bold"
        >
          <LogOut className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-red-400" />
          Sign Out Access
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col md:flex-row h-screen w-full bg-slate-50 overflow-hidden text-slate-900 antialiased selection:bg-blue-100">
      
      {/* MOBILE MOBILE TOP BAR BAR - Only visible below 'md' */}
      <header className="flex md:hidden h-14 w-full items-center justify-between border-b border-slate-200 bg-white px-4 shrink-0 z-40 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded bg-blue-600 flex items-center justify-center text-[10px] font-bold text-white shadow-sm shadow-blue-500/20">E</div>
          <span className="font-black tracking-tight text-sm text-slate-900">Cloud ERP Pro</span>
        </div>
        
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600 transition-colors"
          aria-label="Toggle Navigation Menu"
        >
          {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* MOBILE DRAWER DRAWER OVERLAY - Animates from left */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          {/* Dark Backdrop */}
          <div 
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs transition-opacity duration-300"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          {/* Sliding Content Pane */}
          <div className="relative w-72 max-w-[80vw] h-full shadow-2xl animate-in slide-in-from-left duration-200">
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="absolute top-4 right-[-3rem] p-2 bg-slate-900 text-slate-400 rounded-full hover:text-white print:hidden shadow-lg border border-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
            <NavigationContent />
          </div>
        </div>
      )}

      {/* PERSISTENT SIDEBAR - Only visible on 'md' screens and up */}
      <aside className="hidden md:flex w-64 h-full flex-col shrink-0 shadow-xl shadow-slate-950/5 relative z-30">
        <NavigationContent />
      </aside>

      {/* MAIN LAYOUT CANVAS CANVAS */}
      <main className="flex-1 h-full overflow-y-auto bg-slate-50 relative z-10">
        <div className="min-h-full">
          {children}
        </div>
      </main>

      {/* Global CSS injections for customized clean elements */}
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.08);
          border-radius: 99px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.18);
        }
      `}</style>
    </div>
  );
}