// src/actions/billing.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { tenants } from '@/db/schema';
import { eq } from 'drizzle-orm';
import Razorpay from 'razorpay';

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_mock',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'mock_secret',
});

// 1. Fetch Billing Details for the UI (New)
export async function getBillingDetails() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };

  // 🔒 RBAC HARD LOCK: Only Admins can see or manage billing!
  if (session.user.role !== 'ADMIN') {
    return { success: false, error: "Access Denied: Only Shop Administrators can manage billing and subscriptions." };
  }

  try {
    const [tenant] = await db
      .select({
        id: tenants.id,
        subscriptionStatus: tenants.subscriptionStatus,
        createdAt: tenants.createdAt,
        subscriptionEndsAt: tenants.subscriptionEndsAt,
      })
      .from(tenants)
      .where(eq(tenants.id, session.user.tenantId));

    if (!tenant) return { success: false, error: "System Error: Tenant profile not found." };

    return { success: true, data: tenant };
  } catch (error) {
    console.error("Failed to fetch billing details:", error);
    return { success: false, error: "System Error: Database connection failed." };
  }
}

// 2. Create the Payment Order (Existing)
export async function createBillingOrder() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };

  // 🔒 RBAC HARD LOCK: Instantly reject if they are not an ADMIN
  if (session.user.role !== 'ADMIN') {
    return { success: false, error: "Access Denied: You do not have permission to initiate payments." };
  }

  try {
    // SaaS Pricing: ₹499 per month
    const amountInPaise = 499 * 100; 

    // Create a secure order on Razorpay servers
    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `receipt_tenant_${session.user.tenantId}`,
      notes: {
        tenantId: session.user.tenantId, // CRITICAL: We pass the tenant ID here so the webhook knows who paid
      },
    });

    return { 
      success: true, 
      orderId: order.id, 
      amount: order.amount,
      keyId: process.env.RAZORPAY_KEY_ID 
    };
  } catch (error) {
    console.error("Failed to create Razorpay order:", error);
    return { success: false, error: "Payment gateway error." };
  }
}