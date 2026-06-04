// src/actions/products.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { products } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';

export async function getProducts() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };

  try {
    const data = await db
      .select()
      .from(products)
      .where(eq(products.tenantId, session.user.tenantId))
      .orderBy(desc(products.createdAt));
      
    return { success: true, data };
  } catch (error) {
    console.error("Failed to fetch products:", error);
    return { success: false, error: "Database error." };
  }
}