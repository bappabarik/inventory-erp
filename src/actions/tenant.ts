// src/actions/tenant.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { tenants } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function getTenantProfile() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };

  // 🔒 RBAC HARD LOCK: Instantly reject if they are not an ADMIN
  if (session.user.role !== 'ADMIN') {
    return { success: false, error: "Access Denied: You do not have permission to view or edit profile informations." };
  }

  try {
    const [tenant] = await db
      .select()
      .from(tenants)
      .where(eq(tenants.id, session.user.tenantId));

    if (!tenant) return { success: false, error: "Tenant not found" };

    return { success: true, data: tenant };
  } catch (error) {
    console.error("Failed to fetch tenant profile:", error);
    return { success: false, error: "Database error." };
  }
}

export async function updateTenantProfile(payload: {
  businessName: string;
  gstin: string;
  phone: string;
  email: string;
  address: string;
  dlNumber: string;
  bankDetails: string;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };

  try {
    await db.update(tenants)
      .set({
        businessName: payload.businessName,
        gstin: payload.gstin || null,
        phone: payload.phone || null,
        email: payload.email || null,
        address: payload.address || null,
        dlNumber: payload.dlNumber || null,
        bankDetails: payload.bankDetails || null,
      })
      .where(eq(tenants.id, session.user.tenantId));

    revalidatePath('/settings/profile');
    return { success: true };
  } catch (error) {
    console.error("Failed to update tenant profile:", error);
    return { success: false, error: "Failed to save profile." };
  }
}