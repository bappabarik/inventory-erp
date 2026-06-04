// src/components/auth/SubscriptionGuard.tsx
import { redirect } from 'next/navigation';
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { tenants } from '@/db/schema';
import { eq } from 'drizzle-orm';

export default async function SubscriptionGuard({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  
  // 1. If not logged in at all, redirect to login
  if (!session?.user?.tenantId) {
    redirect('/login');
  }

  // 2. Fetch the absolute latest tenant status directly from the DB
  const [tenant] = await db.select().from(tenants).where(eq(tenants.id, session.user.tenantId));

  if (!tenant) {
    redirect('/login');
  }

  // 3. The Lockout Logic
  const now = new Date();
  let isLockedOut = false;

  if (tenant.subscriptionStatus === 'TRIAL') {
    // Check if the 14-day trial (based on createdAt) has expired
    const trialEndDate = new Date(tenant.createdAt);
    trialEndDate.setDate(trialEndDate.getDate() + 14);
    if (now > trialEndDate) isLockedOut = true;
  } 
  else if (tenant.subscriptionStatus === 'ACTIVE') {
    // Check if their paid month has expired
    if (tenant.subscriptionEndsAt && now > tenant.subscriptionEndsAt) {
      isLockedOut = true;
    }
  } 
  else {
    // PAST_DUE or CANCELED statuses
    isLockedOut = true;
  }

  // 4. Force Redirect to Billing if locked out
  if (isLockedOut) {
    redirect('/settings/billing?locked=true');
  }

  // If everything is good, render the page!
  return <>{children}</>;
}