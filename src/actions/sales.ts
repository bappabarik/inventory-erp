// src/actions/sales.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { 
  transactions, journalLines, stockMovements, accounts,
  salesInvoices, salesInvoiceItems // <-- NEW TABLES
} from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

type CartItem = {
  productId: string; // <-- Added to link the printed item to the product
  batchId: string;
  quantity: number;
  salePrice: number;
  gstRate: number;
};

type ProcessSalePayload = {
  partyId?: string; 
  paymentMode: 'CASH' | 'CREDIT';
  cart: CartItem[];
};

export async function processSalesInvoice(payload: ProcessSalePayload) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user.tenantId) return { success: false, error: "Unauthorized access." };

  const secureTenantId = session.user.tenantId;

  if (payload.paymentMode === 'CREDIT' && !payload.partyId) {
    return { success: false, error: "A Customer must be selected for Credit sales." };
  }

  try {
    const result = await db.transaction(async (tx) => {
      let totalRevenue = 0;
      let totalTax = 0;

      for (const item of payload.cart) {
        const itemRevenue = item.salePrice * item.quantity;
        const itemTax = itemRevenue * (item.gstRate / 100);
        totalRevenue += itemRevenue;
        totalTax += itemTax;
      }
      const grandTotal = totalRevenue + totalTax;

      // 1. AUTO-PROVISION ACCOUNTS
      const getOrCreateAccount = async (name: string, type: string) => {
        const [existing] = await tx.select().from(accounts)
          .where(and(eq(accounts.tenantId, secureTenantId), eq(accounts.name, name)));
        if (existing) return existing.id;
        
        const [newAcc] = await tx.insert(accounts).values({ 
          tenantId: secureTenantId, name, accountType: type 
        }).returning({ id: accounts.id });
        return newAcc.id;
      };

      const debitAccountName = payload.paymentMode === 'CASH' ? 'Cash' : 'Accounts Receivable';
      const assetAccountId = await getOrCreateAccount(debitAccountName, 'ASSET');
      const salesAccountId = await getOrCreateAccount('Sales Revenue', 'REVENUE');
      const gstPayableAccountId = await getOrCreateAccount('GST Payable', 'LIABILITY');

      // 2. Create Transaction
      const [newTx] = await tx.insert(transactions).values({
        tenantId: secureTenantId,
        partyId: payload.partyId || null, 
        referenceType: 'SALES_INVOICE',
        transactionDate: new Date().toISOString().split('T')[0],
      }).returning({ id: transactions.id });

      const txId = newTx.id;

      // 3. Create the Physical Invoice Record (NEW)
      const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;
      const [invoice] = await tx.insert(salesInvoices).values({
        tenantId: secureTenantId,
        transactionId: txId,
        customerId: payload.partyId || null,
        invoiceNumber: invoiceNumber,
        paymentMode: payload.paymentMode,
        totalAmount: grandTotal.toFixed(2),
        discountAmount: '0.00', // Hardcoded for this iteration
        taxAmount: totalTax.toFixed(2),
      }).returning({ id: salesInvoices.id });

      // 4. Process Cart Items for Stock and Print
      const stockMovementsData = [];
      const invoiceItemsData = [];

      for (const item of payload.cart) {
        const itemRevenue = item.salePrice * item.quantity;
        const itemTax = itemRevenue * (item.gstRate / 100);
        const lineTotal = itemRevenue + itemTax;

        // Prepare physical invoice line item
        invoiceItemsData.push({
          invoiceId: invoice.id,
          productId: item.productId,
          batchId: item.batchId,
          quantity: item.quantity.toFixed(2),
          unitPrice: item.salePrice.toFixed(2),
          discount: '0.00',
          taxAmount: itemTax.toFixed(2),
          lineTotal: lineTotal.toFixed(2),
        });

        // Prepare inventory reduction
        stockMovementsData.push({
          tenantId: secureTenantId,
          batchId: item.batchId,
          transactionId: txId,
          movementType: 'OUT',
          quantity: (-item.quantity).toFixed(2), 
        });
      }

      await tx.insert(salesInvoiceItems).values(invoiceItemsData);
      await tx.insert(stockMovements).values(stockMovementsData);

      // 5. Double-Entry Journal Lines
      await tx.insert(journalLines).values([
        {
          transactionId: txId,
          accountId: assetAccountId,
          debitAmount: grandTotal.toFixed(2), 
          creditAmount: '0.00',
        },
        {
          transactionId: txId,
          accountId: salesAccountId,
          debitAmount: '0.00',
          creditAmount: totalRevenue.toFixed(2),
        },
        {
          transactionId: txId,
          accountId: gstPayableAccountId,
          debitAmount: '0.00',
          creditAmount: totalTax.toFixed(2),
        }
      ]);

      // Return the new Invoice ID so the frontend can route to the print page!
      return { success: true, invoiceId: invoice.id, error: null };
    });

    revalidatePath('/pos');
    return result;
  } catch (error) {
    console.error("Atomic Sale Transaction Failed:", error);
    return { success: false, error: "Failed to process sale.", invoiceId: undefined };
  }
}