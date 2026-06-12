// src/actions/reports.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { journalLines, accounts, stockMovements, productBatches, transactions } from '@/db/schema';
import { eq, and, sql } from 'drizzle-orm';

export async function getProfitAndLoss() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };

  const tenantId = session.user.tenantId;

  // 🔒 RBAC HARD LOCK: Instantly reject if they are not an ADMIN
  if (session.user.role !== 'ADMIN') {
    return { success: false, error: "Access Denied: You do not have permission to view financial statements." };
  }

  try {
    // 1. Calculate Total Sales Revenue from the Ledger
    // Revenue = SUM(Credits) - SUM(Debits) in the Revenue account
    const [revenueResult] = await db
      .select({
        total: sql<number>`COALESCE(SUM(CAST(${journalLines.creditAmount} AS NUMERIC) - CAST(${journalLines.debitAmount} AS NUMERIC)), 0)`.mapWith(Number)
      })
      .from(journalLines)
      .innerJoin(accounts, eq(journalLines.accountId, accounts.id))
      .where(
        and(
          eq(accounts.tenantId, tenantId),
          eq(accounts.name, 'Sales Revenue')
        )
      );
    
    const totalRevenue = revenueResult?.total || 0;

    // 2. Calculate Cost of Goods Sold (COGS)
    // We look at all stock that went 'OUT' for a sale, and multiply by its cost basis.
    // NOTE: For this MVP, we assume a standard 30% retailer margin if you don't have a strict purchasePrice column yet.
    // (Cost = MRP * 0.7). In production, replace `mrp * 0.7` with your actual `purchasePrice` column.
    const [cogsResult] = await db
      .select({
        total: sql<number>`COALESCE(SUM(ABS(CAST(${stockMovements.quantity} AS NUMERIC)) * (CAST(${productBatches.mrp} AS NUMERIC) * 0.7)), 0)`.mapWith(Number)
      })
      .from(stockMovements)
      .innerJoin(productBatches, eq(stockMovements.batchId, productBatches.id))
      .innerJoin(transactions, eq(stockMovements.transactionId, transactions.id))
      .where(
        and(
          eq(stockMovements.tenantId, tenantId),
          eq(stockMovements.movementType, 'OUT'),
          eq(transactions.referenceType, 'SALES_INVOICE')
        )
      );

    const totalCogs = cogsResult?.total || 0;

    // 3. Calculate Gross Profit
    const grossProfit = totalRevenue - totalCogs;
    const grossMarginPercent = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

    return { 
      success: true, 
      data: {
        revenue: totalRevenue,
        cogs: totalCogs,
        grossProfit: grossProfit,
        margin: grossMarginPercent
      },
      error: null,
    };
  } catch (error) {
    console.error("Failed to generate P&L:", error);
    return { success: false, error: "Failed to generate report." };
  }
}


export async function getTrialBalance() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const tenantId = session.user.tenantId;

  // 🔒 RBAC HARD LOCK: Instantly reject if they are not an ADMIN
  if (session.user.role !== 'ADMIN') {
    return { success: false, error: "Access Denied: You do not have permission to view financial statements." };
  }

  try {
    // Group by account and sum all debits and credits
    const rawBalances = await db
      .select({
        accountId: accounts.id,
        accountName: accounts.name,
        accountType: accounts.accountType,
        totalDebit: sql<number>`COALESCE(SUM(CAST(${journalLines.debitAmount} AS NUMERIC)), 0)`.mapWith(Number),
        totalCredit: sql<number>`COALESCE(SUM(CAST(${journalLines.creditAmount} AS NUMERIC)), 0)`.mapWith(Number),
      })
      .from(accounts)
      .leftJoin(journalLines, eq(accounts.id, journalLines.accountId))
      // Join transactions just to ensure we only count ledger lines for this specific tenant's transactions
      .leftJoin(transactions, eq(journalLines.transactionId, transactions.id))
      .where(eq(accounts.tenantId, tenantId))
      .groupBy(accounts.id, accounts.name, accounts.accountType);

    // Calculate the NET balance for the Trial Balance presentation
    const processedBalances = rawBalances.map(acc => {
      const net = acc.totalDebit - acc.totalCredit;
      return {
        ...acc,
        debitBalance: net > 0 ? net : 0,
        creditBalance: net < 0 ? Math.abs(net) : 0,
      };
    }).filter(acc => acc.debitBalance > 0 || acc.creditBalance > 0); // Hide accounts with 0 balance

    return { success: true, data: processedBalances };
  } catch (error) {
    console.error("Failed to generate Trial Balance:", error);
    return { success: false, error: "Failed to generate report." };
  }
}


export async function getBalanceSheet() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const tenantId = session.user.tenantId;

  // 🔒 RBAC HARD LOCK: Instantly reject if they are not an ADMIN
  if (session.user.role !== 'ADMIN') {
    return { success: false, error: "Access Denied: You do not have permission to view financial statements." };
  }

  try {
    const rawBalances = await db
      .select({
        accountId: accounts.id,
        accountName: accounts.name,
        accountType: accounts.accountType,
        totalDebit: sql<number>`COALESCE(SUM(CAST(${journalLines.debitAmount} AS NUMERIC)), 0)`.mapWith(Number),
        totalCredit: sql<number>`COALESCE(SUM(CAST(${journalLines.creditAmount} AS NUMERIC)), 0)`.mapWith(Number),
      })
      .from(accounts)
      .leftJoin(journalLines, eq(accounts.id, journalLines.accountId))
      .leftJoin(transactions, eq(journalLines.transactionId, transactions.id))
      .where(eq(accounts.tenantId, tenantId))
      .groupBy(accounts.id, accounts.name, accounts.accountType);

    const assets: { name: string; amount: number }[] = [];
    const liabilities: { name: string; amount: number }[] = [];
    let totalRevenue = 0;
    let totalExpenses = 0;

    rawBalances.forEach(acc => {
      // Normal balance for Assets and Expenses is Debit (Debit - Credit)
      // Normal balance for Liabilities and Revenue is Credit (Credit - Debit)
      
      if (acc.accountType === 'ASSET') {
        const balance = acc.totalDebit - acc.totalCredit;
        if (balance !== 0) assets.push({ name: acc.accountName, amount: balance });
      } 
      else if (acc.accountType === 'LIABILITY') {
        const balance = acc.totalCredit - acc.totalDebit;
        if (balance !== 0) liabilities.push({ name: acc.accountName, amount: balance });
      }
      else if (acc.accountType === 'REVENUE') {
        totalRevenue += (acc.totalCredit - acc.totalDebit);
      }
      else if (acc.accountType === 'EXPENSE') {
        totalExpenses += (acc.totalDebit - acc.totalCredit);
      }
    });

    // Net Income (Profit) acts as Equity for this MVP
    const netIncome = totalRevenue - totalExpenses;
    if (netIncome !== 0) {
      liabilities.push({ name: 'Retained Earnings (Net Profit)', amount: netIncome });
    }

    const totalAssets = assets.reduce((sum, item) => sum + item.amount, 0);
    const totalLiabilitiesAndEquity = liabilities.reduce((sum, item) => sum + item.amount, 0);

    return { 
      success: true, 
      data: { assets, liabilities, totalAssets, totalLiabilitiesAndEquity } 
    };
  } catch (error) {
    console.error("Failed to generate Balance Sheet:", error);
    return { success: false, error: "Failed to generate report." };
  }
}