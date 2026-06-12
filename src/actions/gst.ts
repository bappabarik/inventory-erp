// src/actions/gst.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { transactions, stockMovements, productBatches, products, parties } from '@/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { float } from "drizzle-orm/mysql-core";

export async function generateGSTR1() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const tenantId = session.user.tenantId;

   // 🔒 RBAC HARD LOCK: Instantly reject if they are not an ADMIN
  if (session.user.role !== 'ADMIN') {
    return { success: false, error: "Access Denied: You do not have permission to view financial statements." };
  }

  try {
    // Fetch raw invoice data grouped by transaction and tax rate
    const rawData = await db
      .select({
        invoiceId: transactions.id,
        date: transactions.transactionDate,
        partyName: parties.name,
        gstin: parties.gstin,
        // Calculate Base Taxable Value
        taxableValue: sql<number>`SUM(ABS(CAST(${stockMovements.quantity} AS NUMERIC)) * CAST(${productBatches.mrp} AS NUMERIC))`.mapWith(Number),
        gstRate: products.gstRate,
      })
      .from(transactions)
      .leftJoin(parties, eq(transactions.partyId, parties.id))
      .innerJoin(stockMovements, eq(transactions.id, stockMovements.transactionId))
      .innerJoin(productBatches, eq(stockMovements.batchId, productBatches.id))
      .innerJoin(products, eq(productBatches.productId, products.id))
      .where(
        and(
          eq(transactions.tenantId, tenantId),
          eq(transactions.referenceType, 'SALES_INVOICE')
        )
      )
      .groupBy(transactions.id, transactions.transactionDate, parties.name, parties.gstin, products.gstRate);

    // Process the data into Government-ready buckets
    const b2bInvoices = [];
    const b2cSummary = new Map<number, { taxableValue: number, cgst: number, sgst: number }>();

    for (const row of rawData) {
      const taxAmount = row.taxableValue * (parseFloat(row.gstRate) / 100);
      const cgst = taxAmount / 2;
      const sgst = taxAmount / 2;

      // Rule: If Party has a GSTIN, it's a B2B sale
      if (row.gstin && row.gstin.trim() !== '') {
        b2bInvoices.push({
          invoiceId: row.invoiceId,
          date: row.date,
          partyName: row.partyName,
          gstin: row.gstin,
          taxableValue: row.taxableValue,
          gstRate: row.gstRate,
          cgst,
          sgst,
          total: row.taxableValue + taxAmount
        });
      } else {
        // Rule: If no GSTIN, it's B2C. Aggregate by GST Rate.
        const current = b2cSummary.get(parseFloat(row.gstRate)) || { taxableValue: 0, cgst: 0, sgst: 0 };
        b2cSummary.set(parseFloat(row.gstRate), {
          taxableValue: current.taxableValue + row.taxableValue,
          cgst: current.cgst + cgst,
          sgst: current.sgst + sgst
        });
      }
    }

    // Convert the B2C Map back into an array for the frontend
    const b2cArray = Array.from(b2cSummary.entries()).map(([rate, amounts]) => ({
      rate,
      ...amounts,
      total: amounts.taxableValue + amounts.cgst + amounts.sgst
    }));

    return { 
      success: true, 
      data: { b2b: b2bInvoices, b2c: b2cArray } 
    };

  } catch (error) {
    console.error("Failed to generate GSTR-1:", error);
    return { success: false, error: "Failed to generate report." };
  }
}