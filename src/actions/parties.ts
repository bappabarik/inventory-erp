// src/actions/parties.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { parties, transactions, journalLines, accounts } from '@/db/schema';
import { eq, desc, and, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function createParty(payload: {
  type: 'CUSTOMER' | 'SUPPLIER';
  name: string;
  phone?: string;
  email?: string;
  gstin?: string;
  address?: string;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };

  try {
    const [newParty] = await db.insert(parties).values({
      tenantId: session.user.tenantId,
      ...payload,
    }).returning();

    // Force Next.js to refresh the page cache so the new party appears instantly
    revalidatePath('/parties'); 
    
    return { success: true, party: newParty };
  } catch (error) {
    console.error("Failed to create party:", error);
    return { success: false, error: "Database error" };
  }
}

export async function getParties(type?: 'CUSTOMER' | 'SUPPLIER') {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };

  try {
    let conditions = eq(parties.tenantId, session.user.tenantId);
    
    if (type) {
      conditions = and(conditions, eq(parties.type, type)) as any;
    }

    const data = await db
      .select()
      .from(parties)
      .where(conditions)
      .orderBy(desc(parties.createdAt));

    return { success: true, data };
  } catch (error) {
    console.error("Failed to fetch parties:", error);
    return { success: false, error: "Database error" };
  }
}



export async function getPartyBalances() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const tenantId = session.user.tenantId;

  try {
    // 1. Find the master Accounts Receivable account for this business
    const [arAccount] = await db
      .select()
      .from(accounts)
      .where(and(eq(accounts.tenantId, tenantId), eq(accounts.name, 'Accounts Receivable')));

    // If the account doesn't exist yet, no credit sales have ever been made
    if (!arAccount) return { success: true, data: [] };

    // 2. Calculate the exact balance for each party
    // Balance = SUM(Debits) - SUM(Credits)
    const balances = await db
      .select({
        partyId: parties.id,
        name: parties.name,
        phone: parties.phone,
        type: parties.type,
        // Cast string amounts to numeric for database math
        balance: sql<number>`SUM(CAST(${journalLines.debitAmount} AS NUMERIC) - CAST(${journalLines.creditAmount} AS NUMERIC))`.mapWith(Number),
      })
      .from(parties)
      .innerJoin(transactions, eq(parties.id, transactions.partyId))
      .innerJoin(journalLines, eq(transactions.id, journalLines.transactionId))
      .where(
        and(
          eq(parties.tenantId, tenantId),
          eq(journalLines.accountId, arAccount.id)
        )
      )
      .groupBy(parties.id, parties.name, parties.phone, parties.type)
      // Only return parties that actually owe money (balance > 0)
      .having(sql`SUM(CAST(${journalLines.debitAmount} AS NUMERIC) - CAST(${journalLines.creditAmount} AS NUMERIC)) > 0`);

    return { success: true, data: balances };
  } catch (error) {
    console.error("Failed to fetch party balances:", error);
    return { success: false, error: "Failed to calculate ledgers." };
  }
}



export async function getPayableBalances() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const tenantId = session.user.tenantId;

  try {
    const [apAccount] = await db
      .select()
      .from(accounts)
      .where(and(eq(accounts.tenantId, tenantId), eq(accounts.name, 'Accounts Payable')));

    if (!apAccount) return { success: true, data: [] };

    // For Liabilities: Balance = SUM(Credits) - SUM(Debits)
    const balances = await db
      .select({
        partyId: parties.id,
        name: parties.name,
        phone: parties.phone,
        type: parties.type,
        balance: sql<number>`SUM(CAST(${journalLines.creditAmount} AS NUMERIC) - CAST(${journalLines.debitAmount} AS NUMERIC))`.mapWith(Number),
      })
      .from(parties)
      .innerJoin(transactions, eq(parties.id, transactions.partyId))
      .innerJoin(journalLines, eq(transactions.id, journalLines.transactionId))
      .where(
        and(
          eq(parties.tenantId, tenantId),
          eq(journalLines.accountId, apAccount.id)
        )
      )
      .groupBy(parties.id, parties.name, parties.phone, parties.type)
      .having(sql`SUM(CAST(${journalLines.creditAmount} AS NUMERIC) - CAST(${journalLines.debitAmount} AS NUMERIC)) > 0`);

    return { success: true, data: balances };
  } catch (error) {
    console.error("Failed to fetch payable balances:", error);
    return { success: false, error: "Database error." };
  }
}