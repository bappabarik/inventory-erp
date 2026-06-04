// src/app/api/webhooks/razorpay/route.ts
import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/db';
import { tenants } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature');
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || 'mock_webhook_secret';

    // 1. Verify the signature to ensure it actually came from Razorpay
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');

    if (expectedSignature !== signature) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    // 2. Parse the verified payload
    const event = JSON.parse(rawBody);

    // 3. Handle the successful payment event
    if (event.event === 'payment.captured' || event.event === 'order.paid') {
      // Extract the tenantId we securely embedded in the notes earlier
      const tenantId = event.payload.payment.entity.notes.tenantId;

      if (tenantId) {
        // Calculate the new expiry date (30 days from now)
        const newExpiryDate = new Date();
        newExpiryDate.setDate(newExpiryDate.getDate() + 30);

        // Update the Tenant in the database to unlock their software
        await db.update(tenants)
          .set({
            subscriptionStatus: 'ACTIVE',
            subscriptionEndsAt: newExpiryDate,
          })
          .where(eq(tenants.id, tenantId));
          
        console.log(`Successfully upgraded Tenant ${tenantId} to ACTIVE.`);
      }
    }

    return NextResponse.json({ status: 'ok' });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
  }
}