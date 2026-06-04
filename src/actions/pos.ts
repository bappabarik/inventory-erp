// src/actions/pos.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { products, productBatches, stockMovements } from '@/db/schema';
import { eq, and, sql, ilike, or } from 'drizzle-orm';

export async function searchProductForPOS(searchQuery: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const tenantId = session.user.tenantId;

  try {
    const result = await db
      .select({
        productId: products.id,
        batchId: productBatches.id,
        name: products.name,
        batchNumber: productBatches.batchNumber,
        mrp: productBatches.mrp,
        salePrice: productBatches.mrp, // Defaulting sale price to MRP
        gstRate: products.gstRate,
        expiryDate: productBatches.expiryDate,
        // Dynamically calculate stock from the append-only ledger
        availableStock: sql<number>`SUM(${stockMovements.quantity})`.mapWith(Number),
      })
      .from(products)
      .innerJoin(productBatches, eq(products.id, productBatches.productId))
      .leftJoin(stockMovements, eq(productBatches.id, stockMovements.batchId))
      .where(
        and(
          eq(products.tenantId, tenantId),
          // Search by product name OR exact batch number
          or(
            ilike(products.name, `%${searchQuery}%`),
            eq(productBatches.batchNumber, searchQuery)
          )
        )
      )
      .groupBy(products.id, productBatches.id)
      // ONLY return batches that actually have stock left
      .having(sql`SUM(${stockMovements.quantity}) > 0`)
      // FIFO: Order by expiry date ascending so the oldest stock is sold first
      .orderBy(productBatches.expiryDate)
      .limit(1);

    if (result.length === 0) {
      return { success: false, error: "Product not found or out of stock." };
    }

    return { success: true, item: result[0] };
  } catch (error) {
    console.error("Search error:", error);
    return { success: false, error: "Failed to search product." };
  }
}