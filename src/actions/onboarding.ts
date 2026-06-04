// src/actions/onboarding.ts
'use server';

import { db } from '@/db';
import { tenants, users } from '@/db/schema';
import bcrypt from 'bcryptjs';

export async function registerBusiness(payload: {
  businessName: string;
  adminName: string;
  email: string;
  password: string;
}) {
  try {
    // 1. Hash the password before it ever hits the database
    const hashedPassword = await bcrypt.hash(payload.password, 10);

    // 2. Execute an atomic transaction to create both the Tenant and the User
    const result = await db.transaction(async (tx) => {
      // Create the Business (Tenant)
      const [newTenant] = await tx.insert(tenants).values({
        businessName: payload.businessName,
      }).returning({ id: tenants.id });

      // Create the Admin User linked to that Tenant
      const [newUser] = await tx.insert(users).values({
        tenantId: newTenant.id,
        name: payload.adminName,
        email: payload.email,
        passwordHash: hashedPassword,
      }).returning({ id: users.id });

      return { success: true, tenantId: newTenant.id, userId: newUser.id, error: null };
    });

    return result;
  } catch (error) {
    console.log("Registration failed:", error);
    return { success: false, error: "Email might already be in use." };
  }
}