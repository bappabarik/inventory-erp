// src/actions/purchases.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { transactions, journalLines, stockMovements, productBatches, products, accounts } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

type PurchasePayload = {
  partyId?: string;
  paymentMode: 'CASH' | 'CREDIT';
  invoiceNumber: string;
  items: {
    productId: string;
    batchNumber: string;
    quantity: number;
    freeQuantity?: number;
    purchaseRate: number; // Cost to you
    ptr?: number; // <-- New
    pts?: number; // <-- New
    mrp: number; // Price to customer
    gstRate: number;
    expiryDate: string;
  }[];
};

export async function processPurchaseInvoice(payload: PurchasePayload) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const secureTenantId = session.user.tenantId;

  if (payload.paymentMode === 'CREDIT' && !payload.partyId) {
    return { success: false, error: "A Supplier must be selected for Credit purchases." };
  }

  try {
    const result = await db.transaction(async (tx) => {
      let totalInventoryValue = 0;
      let totalItcValue = 0;

      // 1. AUTO-PROVISION ACCOUNTS
      const getOrCreateAccount = async (name: string, type: string) => {
        const [existing] = await tx.select().from(accounts)
          .where(and(eq(accounts.tenantId, secureTenantId), eq(accounts.name, name)));
        if (existing) return existing.id;
        const [newAcc] = await tx.insert(accounts).values({ tenantId: secureTenantId, name, accountType: type }).returning({ id: accounts.id });
        return newAcc.id;
      };

      const creditAccountName = payload.paymentMode === 'CASH' ? 'Cash' : 'Accounts Payable';
      const creditAccountId = await getOrCreateAccount(creditAccountName, payload.paymentMode === 'CASH' ? 'ASSET' : 'LIABILITY');
      const inventoryAccountId = await getOrCreateAccount('Inventory Asset', 'ASSET');
      const itcAccountId = await getOrCreateAccount('ITC Receivable', 'ASSET'); // Prepping for GSTR-2

      // 2. Create the Purchase Transaction
      const [newTx] = await tx.insert(transactions).values({
        tenantId: secureTenantId,
        partyId: payload.partyId || null,
        referenceType: 'PURCHASE_INVOICE',
        transactionDate: new Date().toISOString().split('T')[0],
      }).returning({ id: transactions.id });

      const txId = newTx.id;

      // 3. Process each item (Batches & Stock)
      for (const item of payload.items) {
        const itemBaseValue = item.quantity * item.purchaseRate;
        const itemTax = itemBaseValue * (item.gstRate / 100);
        
        totalInventoryValue += itemBaseValue;
        totalItcValue += itemTax;

        // Create the Batch
        const [newBatch] = await tx.insert(productBatches).values({
          tenantId: secureTenantId,
          productId: item.productId,
          batchNumber: item.batchNumber,
          purchasePrice: item.purchaseRate.toFixed(2),
          ptr: item.ptr ? item.ptr.toFixed(2) : null,
          pts: item.pts ? item.pts.toFixed(2) : null,
          mrp: item.mrp.toFixed(2),
          expiryDate: item.expiryDate,
        }).returning({ id: productBatches.id });

        // Add Stock Movement (IN)
        await tx.insert(stockMovements).values({
          tenantId: secureTenantId,
          batchId: newBatch.id,
          transactionId: txId,
          movementType: 'IN',
          quantity: item.quantity.toFixed(2),
        });
      }

      const grandTotal = totalInventoryValue + totalItcValue;

      // 4. Double-Entry Journal Lines
      await tx.insert(journalLines).values([
        { // Debit: Inventory Increases
          transactionId: txId,
          accountId: inventoryAccountId,
          debitAmount: totalInventoryValue.toFixed(2),
          creditAmount: '0.00',
        },
        { // Debit: ITC Increases (Tax we can claim back)
          transactionId: txId,
          accountId: itcAccountId,
          debitAmount: totalItcValue.toFixed(2),
          creditAmount: '0.00',
        },
        { // Credit: Cash Decreases OR Liability (AP) Increases
          transactionId: txId,
          accountId: creditAccountId,
          debitAmount: '0.00',
          creditAmount: grandTotal.toFixed(2),
        }
      ]);

      return { success: true, transactionId: txId };
    });

    revalidatePath('/inventory/receive');
    return result;
  } catch (error) {
    console.error("Purchase Transaction Failed:", error);
    return { success: false, error: "Failed to process purchase." };
  }
}