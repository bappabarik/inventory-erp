// src/actions/dashboard.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { transactions, stockMovements, productBatches, products } from '@/db/schema';
import { eq, and, sql, gte, lte } from 'drizzle-orm';

export async function getDashboardMetrics() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) throw new Error("Unauthorized");
  const tenantId = session.user.tenantId;

  // Get Today's Date string (YYYY-MM-DD)
  const today = new Date().toISOString().split('T')[0];

  try {
    // 1. Today's Total Sales Revenue (Gross)
    const [salesResult] = await db
      .select({
        revenue: sql<number>`SUM(ABS(${stockMovements.quantity}) * ${productBatches.mrp})`.mapWith(Number),
        invoiceCount: sql<number>`COUNT(DISTINCT ${transactions.id})`.mapWith(Number),
      })
      .from(transactions)
      .innerJoin(stockMovements, eq(transactions.id, stockMovements.transactionId))
      .innerJoin(productBatches, eq(stockMovements.batchId, productBatches.id))
      .where(
        and(
          eq(transactions.tenantId, tenantId),
          eq(transactions.referenceType, 'SALES_INVOICE'),
          eq(transactions.transactionDate, today)
        )
      );

    // 2. Identify Expiring Stock (Batches expiring in the next 90 days)
    const ninetyDaysFromNow = new Date();
    ninetyDaysFromNow.setDate(ninetyDaysFromNow.getDate() + 90);
    const ninetyDaysStr = ninetyDaysFromNow.toISOString().split('T')[0];

    const expiringStock = await db
      .select({
        productName: products.name,
        batchNumber: productBatches.batchNumber,
        expiryDate: productBatches.expiryDate,
        remainingQty: sql<number>`SUM(${stockMovements.quantity})`.mapWith(Number),
      })
      .from(stockMovements)
      .innerJoin(productBatches, eq(stockMovements.batchId, productBatches.id))
      .innerJoin(products, eq(productBatches.productId, products.id))
      .where(
        and(
          eq(stockMovements.tenantId, tenantId),
          lte(productBatches.expiryDate, ninetyDaysStr),
          gte(productBatches.expiryDate, today) // Hasn't expired *yet*
        )
      )
      .groupBy(products.name, productBatches.batchNumber, productBatches.expiryDate)
      .having(sql`SUM(${stockMovements.quantity}) > 0`)
      .orderBy(productBatches.expiryDate)
      .limit(5);

    return {
      success: true,
      data: {
        todayRevenue: salesResult?.revenue || 0,
        todayInvoices: salesResult?.invoiceCount || 0,
        expiringStock
      }
    };
  } catch (error) {
    console.error("Dashboard fetch failed:", error);
    return { success: false, error: "Failed to load dashboard." };
  }
}