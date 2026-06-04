// src/actions/payments.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { transactions, journalLines, accounts } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function processPaymentReceipt(payload: {
  partyId: string;
  amount: number;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const secureTenantId = session.user.tenantId;

  try {
    const result = await db.transaction(async (tx) => {
      // 1. Fetch the necessary Ledger Accounts
      const getAccount = async (name: string) => {
        const [acc] = await tx.select().from(accounts)
          .where(and(eq(accounts.tenantId, secureTenantId), eq(accounts.name, name)));
        return acc?.id;
      };

      const cashAccountId = await getAccount('Cash');
      const arAccountId = await getAccount('Accounts Receivable');

      if (!cashAccountId || !arAccountId) {
        throw new Error("Critical ledger accounts are missing.");
      }

      // 2. Create the Receipt Transaction Record
      const [newTx] = await tx.insert(transactions).values({
        tenantId: secureTenantId,
        partyId: payload.partyId,
        referenceType: 'PAYMENT_RECEIPT',
        transactionDate: new Date().toISOString().split('T')[0],
      }).returning({ id: transactions.id });

      const txId = newTx.id;

      // 3. Write the Double-Entry Journal Lines
      await tx.insert(journalLines).values([
        {
          // Debit Cash (Asset Increases)
          transactionId: txId,
          accountId: cashAccountId,
          debitAmount: payload.amount.toFixed(2),
          creditAmount: '0.00',
        },
        {
          // Credit Accounts Receivable (Asset Decreases)
          transactionId: txId,
          accountId: arAccountId,
          debitAmount: '0.00',
          creditAmount: payload.amount.toFixed(2),
        }
      ]);

      return { success: true, transactionId: txId };
    });

    // Force Next.js to refresh the ledger page instantly
    revalidatePath('/parties/ledger');

    return result;
  } catch (error) {
    console.error("Payment Receipt Failed:", error);
    return { success: false, error: "Failed to process payment." };
  }
}


export async function processPaymentMade(payload: {
  partyId: string;
  amount: number;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const secureTenantId = session.user.tenantId;

  try {
    const result = await db.transaction(async (tx) => {
      const getAccount = async (name: string) => {
        const [acc] = await tx.select().from(accounts).where(and(eq(accounts.tenantId, secureTenantId), eq(accounts.name, name)));
        return acc?.id;
      };

      const cashAccountId = await getAccount('Cash');
      const apAccountId = await getAccount('Accounts Payable');

      if (!cashAccountId || !apAccountId) throw new Error("Ledger accounts missing.");

      const [newTx] = await tx.insert(transactions).values({
        tenantId: secureTenantId,
        partyId: payload.partyId,
        referenceType: 'PAYMENT_MADE', // Different from receipts
        transactionDate: new Date().toISOString().split('T')[0],
      }).returning({ id: transactions.id });

      await tx.insert(journalLines).values([
        {
          // Debit AP (Liability Decreases)
          transactionId: newTx.id,
          accountId: apAccountId,
          debitAmount: payload.amount.toFixed(2),
          creditAmount: '0.00',
        },
        {
          // Credit Cash (Asset Decreases)
          transactionId: newTx.id,
          accountId: cashAccountId,
          debitAmount: '0.00',
          creditAmount: payload.amount.toFixed(2),
        }
      ]);

      return { success: true, transactionId: newTx.id };
    });

    revalidatePath('/parties/payable');
    return result;
  } catch (error) {
    console.error("Payment Made Failed:", error);
    return { success: false, error: "Failed to process payment." };
  }
}