// src/actions/expiry.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { products, productBatches, stockMovements, transactions, journalLines, accounts } from '@/db/schema';
import { eq, and, sql, asc } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function getExpiringStock() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const tenantId = session.user.tenantId;

  try {
    // Look 90 days into the future
    const thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() + 90);
    const thresholdDateString = thresholdDate.toISOString().split('T')[0];

    const expiringBatches = await db
      .select({
        productId: products.id,
        name: products.name,
        batchId: productBatches.id,
        batchNumber: productBatches.batchNumber,
        expiryDate: productBatches.expiryDate,
        mrp: productBatches.mrp,
        // Dynamically calculate current stock
        stock: sql<number>`SUM(${stockMovements.quantity})`.mapWith(Number),
      })
      .from(products)
      .innerJoin(productBatches, eq(products.id, productBatches.productId))
      .leftJoin(stockMovements, eq(productBatches.id, stockMovements.batchId))
      .where(
        and(
          eq(products.tenantId, tenantId),
          // Only fetch items expiring before our 90-day threshold
          sql`${productBatches.expiryDate} <= ${thresholdDateString}`
        )
      )
      .groupBy(products.id, products.name, productBatches.id, productBatches.batchNumber, productBatches.expiryDate, productBatches.mrp)
      // ONLY return batches that actually have stock left
      .having(sql`SUM(${stockMovements.quantity}) > 0`)
      .orderBy(asc(productBatches.expiryDate));

    return { success: true, data: expiringBatches };
  } catch (error) {
    console.error("Failed to fetch expiring stock:", error);
    return { success: false, error: "Database error." };
  }
}

export async function processWriteOff(payload: { batchId: string, quantity: number, mrp: number }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const secureTenantId = session.user.tenantId;

  try {
    const result = await db.transaction(async (tx) => {
      // Calculate financial loss (Assuming standard 70% cost basis for MVP)
      const lossValue = payload.quantity * (payload.mrp * 0.7);

      // 1. AUTO-PROVISION LEDGER ACCOUNTS
      const getOrCreateAccount = async (name: string, type: string) => {
        const [existing] = await tx.select().from(accounts)
          .where(and(eq(accounts.tenantId, secureTenantId), eq(accounts.name, name)));
        if (existing) return existing.id;
        const [newAcc] = await tx.insert(accounts).values({ tenantId: secureTenantId, name, accountType: type }).returning({ id: accounts.id });
        return newAcc.id;
      };

      const lossAccountId = await getOrCreateAccount('Expiry & Breakage Loss', 'EXPENSE');
      const inventoryAccountId = await getOrCreateAccount('Inventory Asset', 'ASSET');

      // 2. Create Transaction
      const [newTx] = await tx.insert(transactions).values({
        tenantId: secureTenantId,
        referenceType: 'STOCK_WRITEOFF',
        transactionDate: new Date().toISOString().split('T')[0],
      }).returning({ id: transactions.id });

      // 3. Log Financial Loss in Journal
      await tx.insert(journalLines).values([
        {
          transactionId: newTx.id,
          accountId: lossAccountId,
          debitAmount: lossValue.toFixed(2), // Expense Increases
          creditAmount: '0.00',
        },
        {
          transactionId: newTx.id,
          accountId: inventoryAccountId,
          debitAmount: '0.00',
          creditAmount: lossValue.toFixed(2), // Asset Decreases
        }
      ]);

      // 4. Remove Stock (Negative Movement)
      await tx.insert(stockMovements).values({
        tenantId: secureTenantId,
        batchId: payload.batchId,
        transactionId: newTx.id,
        movementType: 'OUT',
        quantity: (-payload.quantity).toFixed(2),
      });

      return { success: true };
    });

    revalidatePath('/inventory/expiry');
    return result;
  } catch (error) {
    console.error("Write-Off Failed:", error);
    return { success: false, error: "Failed to write off stock." };
  }
}