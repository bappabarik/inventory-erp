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

export async function createBillingOrder() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };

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