// src/actions/invoices.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { salesInvoices, salesInvoiceItems, transactions, parties, products, productBatches } from '@/db/schema';
import { eq, desc, and } from 'drizzle-orm';

export async function getInvoiceHistory() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  
  const tenantId = session.user.tenantId;

  try {
    // Query the NEW salesInvoices table for a clean list of all past bills
    const history = await db
      .select({
        id: salesInvoices.id,
        invoiceNumber: salesInvoices.invoiceNumber,
        date: transactions.transactionDate,
        customerName: parties.name,
        paymentMode: salesInvoices.paymentMode,
        totalAmount: salesInvoices.totalAmount,
      })
      .from(salesInvoices)
      .innerJoin(transactions, eq(salesInvoices.transactionId, transactions.id))
      .leftJoin(parties, eq(salesInvoices.customerId, parties.id)) // Left join for Walk-in (null) customers
      .where(eq(salesInvoices.tenantId, tenantId))
      .orderBy(desc(salesInvoices.createdAt));

    return { success: true, data: history };
  } catch (error) {
    console.error("Failed to fetch invoices:", error);
    return { success: false, error: "Failed to load invoice history." };
  }
}

export async function getInvoiceById(invoiceId: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const tenantId = session.user.tenantId;

  try {
    // 1. Fetch Master Date from Transaction
    const [master] = await db
      .select({ date: transactions.transactionDate })
      .from(salesInvoices)
      .innerJoin(transactions, eq(salesInvoices.transactionId, transactions.id))
      .where(and(eq(salesInvoices.id, invoiceId), eq(salesInvoices.tenantId, tenantId)));

    if (!master) return { success: false, error: "Invoice not found" };

    // 2. Fetch Line Items from the NEW salesInvoiceItems table
    const items = await db
      .select({
        name: products.name,
        batchNumber: productBatches.batchNumber,
        quantity: salesInvoiceItems.quantity,
        price: salesInvoiceItems.unitPrice, // Changed from MRP to actual billed price
        gstRate: products.gstRate,
        lineTotal: salesInvoiceItems.lineTotal,
      })
      .from(salesInvoiceItems)
      .innerJoin(products, eq(salesInvoiceItems.productId, products.id))
      .innerJoin(productBatches, eq(salesInvoiceItems.batchId, productBatches.id))
      .where(eq(salesInvoiceItems.invoiceId, invoiceId));

    return { success: true, invoice: { id: invoiceId, date: master.date, items } };
  } catch (error) {
    console.error("Failed to fetch invoice:", error);
    return { success: false, error: "Database error." };
  }
}