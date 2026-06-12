// src/actions/gstr2.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { transactions, stockMovements, productBatches, products, parties, journalLines, accounts } from '@/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function generateGSTR2() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const tenantId = session.user.tenantId;

     // 🔒 RBAC HARD LOCK: Instantly reject if they are not an ADMIN
  if (session.user.role !== 'ADMIN') {
    return { success: false, error: "Access Denied: You do not have permission to view financial statements." };
  }

  try {
    const rawData = await db
      .select({
        invoiceId: transactions.id,
        date: transactions.transactionDate,
        partyName: parties.name,
        gstin: parties.gstin,
        // Using purchasePrice for inward valuation
        taxableValue: sql<number>`SUM(ABS(CAST(${stockMovements.quantity} AS NUMERIC)) * CAST(${productBatches.purchasePrice} AS NUMERIC))`.mapWith(Number),
        gstRate: products.gstRate,
      })
      .from(transactions)
      .innerJoin(parties, eq(transactions.partyId, parties.id)) // Only registered suppliers for GSTR-2 B2B
      .innerJoin(stockMovements, eq(transactions.id, stockMovements.transactionId))
      .innerJoin(productBatches, eq(stockMovements.batchId, productBatches.id))
      .innerJoin(products, eq(productBatches.productId, products.id))
      .where(
        and(
          eq(transactions.tenantId, tenantId),
          eq(transactions.referenceType, 'PURCHASE_INVOICE'),
          sql`${parties.gstin} IS NOT NULL` // Must have a GSTIN for ITC claim
        )
      )
      .groupBy(transactions.id, transactions.transactionDate, parties.name, parties.gstin, products.gstRate);

    const b2bPurchases = rawData.map(row => {
      const taxAmount = row.taxableValue * (parseFloat(row.gstRate) / 100);
      return {
        ...row,
        cgst: taxAmount / 2,
        sgst: taxAmount / 2,
        total: row.taxableValue + taxAmount
      };
    });

    return { success: true, data: b2bPurchases };
  } catch (error) {
    console.error("Failed to generate GSTR-2:", error);
    return { success: false, error: "Database error." };
  }
}

// Action to Return Stock to Supplier (Debit Note)
export async function processPurchaseReturn(payload: { batchId: string, quantity: number, supplierId: string }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const secureTenantId = session.user.tenantId;

     // 🔒 RBAC HARD LOCK: Instantly reject if they are not an ADMIN
  if (session.user.role !== 'ADMIN') {
    return { success: false, error: "Access Denied: You do not have permission to view financial statements." };
  }

  try {
    const result = await db.transaction(async (tx) => {
      // 1. Get Batch Details to calculate value
      const [batch] = await tx.select().from(productBatches).where(eq(productBatches.id, payload.batchId));
      if (!batch) throw new Error("Batch not found");

      const returnValue = payload.quantity * Number(batch.purchasePrice);

      // 2. Fetch required accounts
      const getAccount = async (name: string) => {
        const [acc] = await tx.select().from(accounts).where(and(eq(accounts.tenantId, secureTenantId), eq(accounts.name, name)));
        return acc?.id;
      };
      
      const apAccountId = await getAccount('Accounts Payable');
      const inventoryAccountId = await getAccount('Inventory Asset');
      if (!apAccountId || !inventoryAccountId) throw new Error("Ledger accounts missing.");

      // 3. Create Debit Note Transaction
      const [newTx] = await tx.insert(transactions).values({
        tenantId: secureTenantId,
        partyId: payload.supplierId,
        referenceType: 'PURCHASE_RETURN', // Debit Note
        transactionDate: new Date().toISOString().split('T')[0],
      }).returning({ id: transactions.id });

      // 4. Double Entry (Decrease Liability, Decrease Asset)
      await tx.insert(journalLines).values([
        { // Debit AP (We owe them less money)
          transactionId: newTx.id,
          accountId: apAccountId,
          debitAmount: returnValue.toFixed(2),
          creditAmount: '0.00',
        },
        { // Credit Inventory (Stock is leaving)
          transactionId: newTx.id,
          accountId: inventoryAccountId,
          debitAmount: '0.00',
          creditAmount: returnValue.toFixed(2),
        }
      ]);

      // 5. Remove Stock
      await tx.insert(stockMovements).values({
        tenantId: secureTenantId,
        batchId: payload.batchId,
        transactionId: newTx.id,
        movementType: 'OUT',
        quantity: (-Math.abs(payload.quantity)).toFixed(2),
      });

      return { success: true };
    });

    revalidatePath('/reports/gstr2');
    return result;
  } catch (error) {
    console.error("Purchase Return Failed:", error);
    return { success: false, error: "Failed to process return." };
  }
}