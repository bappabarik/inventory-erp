// src/app/page.tsx
import Link from 'next/link';

import {
  ArrowRight, BarChart3, CheckCircle2, Package, ShieldCheck, Zap,
  Calculator, Users, RefreshCw, Star, Lock, Database, FileOutput, Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

// ---------- data ----------

const FEATURES = [
  {
    icon: <Zap className="h-5 w-5" />,
    color: 'bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white',
    title: 'Lightning POS',
    desc: 'Keyboard-first billing. Scan barcodes, manage Udhaar credit, and print GST-compliant A4 or thermal invoices instantly.',
  },
  {
    icon: <ShieldCheck className="h-5 w-5" />,
    color: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white',
    title: 'Auto GST compliance',
    desc: 'GSTR-1 and GSTR-2 reports generated automatically as you bill. Stop worrying about tax season.',
  },
  {
    icon: <Package className="h-5 w-5" />,
    color: 'bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white',
    title: 'Smart inventory',
    desc: 'Track PTR, MRP, and strict batch expiries. Auto-alerts for low stock and one-click purchase order generation.',
  },
  {
    icon: <Calculator className="h-5 w-5" />,
    color: 'bg-violet-50 text-violet-600 group-hover:bg-violet-600 group-hover:text-white',
    title: 'Double-entry accounting',
    desc: 'Full trial balance, P&L, and balance sheet generated in real time — no manual journal entries needed.',
  },
  {
    icon: <Users className="h-5 w-5" />,
    color: 'bg-sky-50 text-sky-600 group-hover:bg-sky-600 group-hover:text-white',
    title: 'Multi-user roles',
    desc: 'Separate access for cashiers, managers, and admins. Full audit trail on every transaction.',
  },
  {
    icon: <RefreshCw className="h-5 w-5" />,
    color: 'bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white',
    title: 'Automated reorders',
    desc: 'Set reorder thresholds per SKU and let the system raise purchase orders before you run out of stock.',
  },
];

const STATS = [
  { num: '2,400+', label: 'Shops on the platform' },
  { num: '₹180Cr+', label: 'Invoices processed monthly' },
  { num: '99.9%', label: 'Uptime SLA' },
  { num: '<2s', label: 'Average invoice generation' },
];

const TESTIMONIALS = [
  {
    quote: 'GST filing used to take two full days. With Cloud ERP Pro it takes under 30 minutes. The GSTR-2 auto-fill alone is worth the subscription.',
    name: 'Rajesh Sharma',
    shop: 'Sharma Medical Store, Jaipur',
    initials: 'RS',
    avatarBg: 'bg-blue-100 text-blue-700',
  },
  {
    quote: 'Batch expiry tracking saved us from a major loss — the system flagged 40 units expiring two weeks in advance. Essential for any medical shop.',
    name: 'Priya Desai',
    shop: 'Desai Pharma, Surat',
    initials: 'PD',
    avatarBg: 'bg-emerald-100 text-emerald-700',
  },
  {
    quote: 'Moved from Tally in one afternoon. The import tool handled all my old data, and billing is at least 3× faster now.',
    name: 'Arvind Kumar',
    shop: 'Kumar FMCG Distributors, Lucknow',
    initials: 'AK',
    avatarBg: 'bg-amber-100 text-amber-700',
  },
];

const PLAN_FEATURES = [
  'Lightning POS + barcode scanning',
  'Auto GSTR-1 & GSTR-2 reports',
  'Batch expiry & inventory tracking',
  'Double-entry trial balance & P&L',
  'Multi-user role access (Cashier / Admin)',
  'Priority email support',
];

const TRUST_ITEMS = [
  { icon: <ShieldCheck className="h-4 w-4 text-emerald-500" />, text: 'Secure checkout via Razorpay' },
  { icon: <Database className="h-4 w-4 text-emerald-500" />, text: 'Daily encrypted backups' },
  { icon: <FileOutput className="h-4 w-4 text-emerald-500" />, text: 'Export your data any time' },
];

const FAQS = [
  {
    q: 'Can I import data from Marg or Tally?',
    a: 'Yes. Cloud ERP Pro supports CSV and Excel import for your item master, party ledger, and opening balances. Our support team helps with migration at no extra cost.',
  },
  {
    q: 'Does it work offline?',
    a: 'Billing continues if your internet drops momentarily. Transactions sync automatically once you are back online.',
  },
  {
    q: 'Is my data safe?',
    a: 'All data is encrypted at rest and in transit. Daily automated backups are retained for 30 days. You can export a full copy any time.',
  },
  {
    q: 'What hardware do I need?',
    a: 'Any browser on Windows, Mac, or Android works. Compatible with USB barcode scanners and ESC/POS thermal printers out of the box.',
  },
];

// ---------- page ----------

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-blue-200">

      {/* ── Navigation ─────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 border-b border-slate-100 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 shadow-md shadow-blue-600/20">
              <BarChart3 className="h-4.5 w-4.5 text-white" />
            </div>
            <span className="hidden text-lg font-black tracking-tight sm:block">Cloud ERP Pro</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="hidden text-sm font-semibold text-slate-500 transition-colors hover:text-blue-600 sm:block px-3 py-2"
            >
              Sign in
            </Link>
            <Link href="/login">
              <Button className="rounded-full bg-slate-900 px-5 text-white shadow-lg shadow-slate-900/10 transition-colors hover:bg-blue-600">
                Start free trial
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ───────────────────────────────────────────────── */}
      <section className="relative overflow-hidden px-4 pb-24 pt-20 sm:px-6 lg:pb-36 lg:pt-32">
        {/* dot-grid background */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] bg-size-[18px_18px] opacity-60"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-white via-transparent to-white"
        />

        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 shadow-sm sm:text-sm">
            <Zap className="h-4 w-4 fill-blue-500" />
            The modern alternative to Marg &amp; Tally
          </div>

          <h1 className="mb-5 text-4xl font-black leading-[1.1] tracking-tight text-slate-900 sm:text-5xl md:text-6xl lg:text-7xl">
            Run your entire retail<br className="hidden sm:block" /> business from the{' '}
            <span className="bg-linear-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">
              cloud.
            </span>
          </h1>

          <p className="mx-auto mb-9 max-w-2xl text-base leading-relaxed text-slate-500 sm:text-lg">
            Lightning-fast POS, automated GSTR compliance, batch expiry tracking, and
            perfect double-entry accounting — built specifically for Indian retail.
          </p>

          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <Link href="/login" className="w-full sm:w-auto">
              <Button className="h-14 w-full rounded-full bg-blue-600 px-8 text-lg font-semibold text-white shadow-xl shadow-blue-600/30 transition-all hover:-translate-y-0.5 hover:bg-blue-700 sm:w-auto">
                Start 14-day free trial <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <p className="flex items-center gap-1.5 text-sm font-medium text-slate-400">
              <ShieldCheck className="h-4 w-4" /> No credit card required
            </p>
          </div>
        </div>
      </section>

      {/* ── Social proof strip ─────────────────────────────────── */}
      <div className="border-y border-slate-100 bg-slate-50 py-6 px-4 sm:px-6">
        <p className="mb-4 text-center text-xs font-semibold uppercase tracking-widest text-slate-400">
          Trusted by shops across India
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {['Pharmacy', 'FMCG Distributor', 'General Store', 'Wholesale', 'Medical Store'].map((t) => (
            <span
              key={t}
              className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-500"
            >
              {t}
            </span>
          ))}
        </div>
      </div>

      {/* ── Features ───────────────────────────────────────────── */}
      <section className="px-4 py-20 sm:px-6 lg:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="mb-14 text-center">
            <h2 className="mb-3 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
              Everything you need to scale
            </h2>
            <p className="mx-auto max-w-xl text-lg text-slate-500">
              Leave pen-and-paper and legacy desktop software behind. Cloud ERP Pro automates the heavy lifting.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon, color, title, desc }) => (
              <div
                key={title}
                className="group rounded-2xl border border-slate-100 bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-200 hover:shadow-lg"
              >
                <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl transition-all duration-300 ${color}`}>
                  {icon}
                </div>
                <h3 className="mb-2 text-base font-bold text-slate-900">{title}</h3>
                <p className="text-sm leading-relaxed text-slate-500">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats ──────────────────────────────────────────────── */}
      <section className="border-y border-slate-100 bg-slate-50 px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 lg:grid-cols-4">
            {STATS.map(({ num, label }) => (
              <div key={label} className="bg-white px-6 py-8 text-center sm:py-10">
                <p className="mb-1 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">{num}</p>
                <p className="text-sm text-slate-500">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ───────────────────────────────────────── */}
      <section className="px-4 py-20 sm:px-6 lg:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 text-center">
            <h2 className="mb-3 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
              Loved by shop owners
            </h2>
            <p className="text-lg text-slate-500">
              Join thousands of retailers who switched from pen-and-paper and legacy software.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {TESTIMONIALS.map(({ quote, name, shop, initials, avatarBg }) => (
              <div
                key={name}
                className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-7 shadow-sm"
              >
                <div className="flex gap-0.5 text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400" />
                  ))}
                </div>
                <blockquote className="flex-1 text-sm leading-relaxed text-slate-600">
                  &ldquo;{quote}&rdquo;
                </blockquote>
                <div className="flex items-center gap-3 border-t border-slate-100 pt-4">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${avatarBg}`}>
                    {initials}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{name}</p>
                    <p className="text-xs text-slate-400">{shop}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ────────────────────────────────────────────── */}
      <section className="bg-slate-50 px-4 py-20 sm:px-6 lg:py-28 border-y border-slate-100">
        <div className="mx-auto max-w-5xl">
          <div className="mb-12 text-center">
            <h2 className="mb-3 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
              Simple, transparent pricing
            </h2>
            <p className="text-lg text-slate-500">One flat monthly rate. Unlimited users. Unlimited invoices.</p>
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">
            <div className="grid lg:grid-cols-2">
              {/* left */}
              <div className="p-8 sm:p-10 lg:p-12">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                  Enterprise features. Startup price.
                </div>
                <h3 className="mb-1 text-2xl font-black text-slate-900">Cloud ERP Pro</h3>
                <p className="mb-6 text-slate-500">The full suite of retail tools, no hidden charges.</p>

                <div className="mb-8 flex items-baseline gap-1">
                  <span className="text-6xl font-black tracking-tighter text-slate-900">₹499</span>
                  <span className="text-base text-slate-400">/month</span>
                </div>

                <ul className="space-y-3">
                  {PLAN_FEATURES.map((f) => (
                    <li key={f} className="flex items-center gap-3 text-sm text-slate-600">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-500" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>

              {/* right */}
              <div className="flex flex-col gap-5 border-t border-slate-100 bg-slate-50 p-8 sm:p-10 lg:border-l lg:border-t-0 lg:p-12">
                <h3 className="text-lg font-bold text-slate-900">Start your free trial</h3>
                <p className="text-sm text-slate-500">14 days free — no credit card needed. Cancel any time.</p>

                <Link href="/login">
                  <Button className="h-13 w-full rounded-xl bg-blue-600 py-3 text-base font-bold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-700">
                    Create account <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>

                <hr className="border-slate-200" />

                <div className="space-y-3">
                  {TRUST_ITEMS.map(({ icon, text }) => (
                    <div key={text} className="flex items-center gap-2.5 text-sm text-slate-500">
                      {icon} {text}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* bottom bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-8 py-4 sm:px-10">
              <p className="flex items-center gap-1.5 text-xs text-slate-400">
                <Info className="h-3.5 w-3.5" /> All prices include 18% GST. Annual billing saves 20%.
              </p>
              <Link href="/login" className="text-xs font-medium text-blue-600 hover:underline">
                Compare plans →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────────────── */}
      <section className="px-4 py-20 sm:px-6 lg:py-28">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-10 text-center text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
            Frequently asked questions
          </h2>
          <div className="grid gap-6 sm:grid-cols-2">
            {FAQS.map(({ q, a }) => (
              <div key={q} className="rounded-2xl border border-slate-100 bg-white p-7 shadow-sm">
                <h4 className="mb-2 font-bold text-slate-900">{q}</h4>
                <p className="text-sm leading-relaxed text-slate-500">{a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ─────────────────────────────────────────── */}
      <section className="px-4 pb-20 sm:px-6">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-linear-to-br from-slate-900 to-slate-800 px-8 py-14 text-center shadow-2xl sm:px-12">
          <h2 className="mb-4 text-3xl font-black tracking-tight text-white sm:text-4xl">
            Ready to upgrade your shop?
          </h2>
          <p className="mx-auto mb-8 max-w-lg text-slate-400">
            Join 2,400+ retailers already running smarter on Cloud ERP Pro.
          </p>
          <Link href="/login">
            <Button className="h-14 rounded-full bg-white px-10 text-lg font-bold text-slate-900 shadow-xl transition-all hover:-translate-y-0.5 hover:bg-blue-50">
              Start your free trial <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
          <p className="mt-4 text-sm text-slate-500">No credit card required · Cancel any time</p>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <footer className="border-t border-slate-100 bg-slate-50 px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-200">
              <BarChart3 className="h-4 w-4 text-slate-600" />
            </div>
            <span className="font-bold text-slate-800">Cloud ERP Pro</span>
          </div>

          <nav className="flex flex-wrap gap-5 text-sm text-slate-400">
            {['Privacy', 'Terms', 'Support', 'Contact'].map((l) => (
              <a key={l} href="#" className="transition-colors hover:text-slate-700">{l}</a>
            ))}
          </nav>

          <p className="text-sm text-slate-400">
            © {new Date().getFullYear()} Cloud ERP Technologies. All rights reserved.
          </p>
        </div>
      </footer>

    </div>
  );
}