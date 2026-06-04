// src/actions/master-data.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { products, productBatches, transactions, stockMovements } from '@/db/schema';
import { eq } from 'drizzle-orm';

// 1. Create a Master Product
export async function createProduct(payload: { name: string; hsnCode: string; gstRate: number }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) throw new Error("Unauthorized");
  const tenantId = session.user.tenantId;

  try {
    const [newProduct] = await db.insert(products).values({
      tenantId,
      name: payload.name,
      hsnCode: payload.hsnCode,
      gstRate: payload.gstRate.toString(), // Drizzle decimal handling
    }).returning();
    
    return { success: true, product: newProduct };
  } catch (error) {
    console.error("Failed to create product:", error);
    return { success: false, error: "Database error" };
  }
}

// 2. Receive Incoming Stock (Purchase Order)
export async function receiveStock(payload: {
  productId: string;
  batchNumber: string;
  mrp: number;
  purchasePrice: number;
  expiryDate: string; // YYYY-MM-DD
  quantity: number;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) throw new Error("Unauthorized");
  const tenantId = session.user.tenantId;

  try {
    const result = await db.transaction(async (tx) => {
      // Step A: Create the specific Batch (or fail if duplicate batch number exists for this product)
      const [newBatch] = await tx.insert(productBatches).values({
        tenantId,
        productId: payload.productId,
        batchNumber: payload.batchNumber,
        mrp: payload.mrp.toString(),
        purchasePrice: payload.purchasePrice.toString(),
        expiryDate: payload.expiryDate,
      }).returning({ id: productBatches.id });

      // Step B: Create a Master Transaction Record for the Purchase
      const [newTx] = await tx.insert(transactions).values({
        tenantId,
        referenceType: 'PURCHASE_RECEIPT',
        transactionDate: new Date().toISOString().split('T')[0],
      }).returning({ id: transactions.id });

      // Step C: Write to the Inventory Ledger (Positive Movement = 'IN')
      await tx.insert(stockMovements).values({
        tenantId,
        batchId: newBatch.id,
        transactionId: newTx.id,
        movementType: 'IN',
        quantity: payload.quantity.toString(), 
      });

      // Note: In a full ERP, you would also write Journal Lines here (Debit Inventory Asset, Credit Accounts Payable)
      
      return { success: true, batchId: newBatch.id };
    });

    return result;
  } catch (error) {
    console.error("Failed to receive stock:", error);
    return { success: false, error: "Failed to process stock receipt." };
  }
}