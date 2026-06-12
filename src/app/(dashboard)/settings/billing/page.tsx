// src/app/(dashboard)/settings/billing/page.tsx
"use client";

import { useState, useEffect, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import Script from "next/script";
import { createBillingOrder, getBillingDetails } from "@/actions/billing";
import { Button } from "@/components/ui/button";
import { CheckCircle2, CreditCard, Loader2, ShieldCheck, AlertCircle } from "lucide-react";
import { PageError } from "@/components/shared/PageError";

export default function BillingPage() {
  const searchParams = useSearchParams();
  const isLocked = searchParams.get("locked") === "true";
  
  const [isPending, startTransition] = useTransition();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [billingData, setBillingData] = useState<any>(null);

  useEffect(() => {
    const fetchBilling = async () => {
      const res = await getBillingDetails();
      if (res.success && res.data) {
        setBillingData(res.data);
      } else if (!res.success && res.error) {
        setError(res.error);
      }
      setIsLoading(false);
    };
    fetchBilling();
  }, []);

  const handleUpgrade = async () => {
    startTransition(async () => {
      const res = await createBillingOrder();

      if (!res.success || !res.orderId) {
        alert(res.error || "Failed to initialize payment.");
        return;
      }

      // Open the Razorpay Checkout Popup
      const options = {
        key: res.keyId,
        amount: res.amount,
        currency: "INR",
        name: "Cloud ERP Pro",
        description: "Monthly SaaS Subscription (₹499)",
        order_id: res.orderId,
        handler: function (response: any) {
          alert(`Payment Successful! Payment ID: ${response.razorpay_payment_id}`);
          // Force a reload so the page fetches the new ACTIVE status from the DB
          window.location.reload(); 
        },
        theme: { color: "#0f172a" }, // Slate 900
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    });
  };

  if (isLoading) {
    return <div className="flex h-[calc(100vh-4rem)] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-slate-400" /></div>;
  }

  // 🔒 Render the standard RBAC / System Error screen if needed
  if (error) return <PageError error={error} />;

  // 🧮 DYNAMIC DATE MATH
  const now = new Date();
  let daysRemaining = 0;
  let statusColor = "bg-orange-50 border-orange-200 text-orange-800";
  let statusText = "14-Day Free Trial";

  if (billingData.subscriptionStatus === 'TRIAL') {
    const trialEnd = new Date(billingData.createdAt);
    trialEnd.setDate(trialEnd.getDate() + 14);
    daysRemaining = Math.ceil((trialEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  } else if (billingData.subscriptionStatus === 'ACTIVE') {
    statusColor = "bg-green-50 border-green-200 text-green-800";
    statusText = "Pro Subscription (Active)";
    const subEnd = new Date(billingData.subscriptionEndsAt || now);
    daysRemaining = Math.ceil((subEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  } else {
    statusColor = "bg-red-50 border-red-200 text-red-800";
    statusText = "Subscription Expired";
  }

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 bg-slate-50 min-h-screen">
      
      {/* Lockout Banner (Only shows if they were redirected here by the SubscriptionGuard middleware) */}
      {isLocked && (
        <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl flex items-center gap-3 shadow-sm mb-6 animate-in slide-in-from-top-2">
          <AlertCircle className="h-6 w-6 text-red-600 shrink-0" />
          <div>
            <h3 className="font-bold text-red-900">Subscription Expired</h3>
            <p className="text-sm">
              Your access to the ERP has been temporarily suspended. Please upgrade your plan to restore access.
            </p>
          </div>
        </div>
      )}
      
      <Script src="https://checkout.razorpay.com/v1/checkout.js" />

      <div className="mb-8 border-b pb-4">
        <h1 className="text-3xl font-bold tracking-tight">Billing & Subscription</h1>
        <p className="text-slate-500 mt-1">Manage your ERP software subscription.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        
        {/* DYNAMIC Status Card */}
        <div className="bg-white p-6 rounded-xl shadow-sm border space-y-4">
          <h2 className="text-lg font-bold text-slate-700">Current Plan</h2>

          <div className={`p-4 border rounded-lg ${statusColor}`}>
            <p className="text-sm font-bold uppercase tracking-wider mb-1 opacity-80">Status</p>
            <p className="text-2xl font-black">{statusText}</p>
          </div>

          <div className="space-y-2 text-sm text-slate-600">
            {daysRemaining > 0 ? (
              <p>Your current plan expires in <strong className="text-slate-900">{daysRemaining} days</strong>.</p>
            ) : (
              <p className="text-red-600 font-bold">Your plan has expired.</p>
            )}
            
            {billingData.subscriptionStatus !== 'ACTIVE' && (
              <p>Upgrade to the Pro plan to avoid service interruption and lockouts from the POS system.</p>
            )}
          </div>
        </div>

        {/* Upgrade Card */}
        <div className="bg-slate-900 p-6 rounded-xl shadow-lg border border-slate-800 text-white space-y-6">
          <div>
            <h2 className="text-2xl font-black">ERP Pro Plan</h2>
            <p className="text-slate-400">Everything you need to run your business.</p>
          </div>

          <div className="flex items-baseline gap-1">
            <span className="text-4xl font-black">₹499</span>
            <span className="text-slate-400">/month</span>
          </div>

          <ul className="space-y-3">
            {[
              "Unlimited Invoices",
              "GST GSTR-1 & GSTR-2",
              "Double-Entry Accounting",
              "Inventory & Expiry Tracking",
            ].map((feature, i) => (
              <li key={i} className="flex items-center gap-3 text-slate-300">
                <CheckCircle2 className="h-5 w-5 text-green-400 shrink-0" /> {feature}
              </li>
            ))}
          </ul>

          <Button
            className="w-full h-12 bg-white text-slate-900 hover:bg-slate-100 text-lg font-bold mt-4"
            onClick={handleUpgrade}
            disabled={isPending}
          >
            {isPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <CreditCard className="mr-2 h-5 w-5" />}
            {billingData.subscriptionStatus === 'ACTIVE' ? 'Renew Subscription' : 'Upgrade Now'}
          </Button>

          <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4" /> Secure payments by Razorpay
          </div>
        </div>
      </div>
    </div>
  );
}