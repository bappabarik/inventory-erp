// src/actions/ledger.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { journalLines, accounts, transactions, parties } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';

export async function getGeneralLedger() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const tenantId = session.user.tenantId;

  try {
    const ledger = await db
      .select({
        id: journalLines.id,
        date: transactions.transactionDate,
        referenceType: transactions.referenceType,
        transactionId: transactions.id,
        accountName: accounts.name,
        accountType: accounts.accountType,
        partyName: parties.name,
        debit: journalLines.debitAmount,
        credit: journalLines.creditAmount,
      })
      .from(journalLines)
      .innerJoin(transactions, eq(journalLines.transactionId, transactions.id))
      .innerJoin(accounts, eq(journalLines.accountId, accounts.id))
      .leftJoin(parties, eq(transactions.partyId, parties.id))
      .where(eq(transactions.tenantId, tenantId))
      .orderBy(desc(transactions.transactionDate), desc(transactions.createdAt));

    return { success: true, data: ledger };
  } catch (error) {
    console.error("Failed to fetch general ledger:", error);
    return { success: false, error: "Database error." };
  }
}