// src/actions/procurement.ts
'use server';

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { db } from '@/db';
import { products, stockMovements, productBatches, purchaseOrders, purchaseOrderItems } from '@/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function getLowStockAlerts() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const tenantId = session.user.tenantId;

  try {
    // Dynamically sum stock for every product and compare to reorder level
    const inventory = await db
      .select({
        productId: products.id,
        name: products.name,
        reorderLevel: products.reorderLevel,
        currentStock: sql<number>`COALESCE(SUM(${stockMovements.quantity}), 0)`.mapWith(Number),
      })
      .from(products)
      .leftJoin(productBatches, eq(products.id, productBatches.productId))
      .leftJoin(stockMovements, eq(productBatches.id, stockMovements.batchId))
      .where(eq(products.tenantId, tenantId))
      .groupBy(products.id, products.name, products.reorderLevel)
      // Only return items where stock has fallen below the safety net
      .having(sql`COALESCE(SUM(${stockMovements.quantity}), 0) <= ${products.reorderLevel}`);

    return { success: true, data: inventory };
  } catch (error) {
    console.error("Failed to fetch low stock:", error);
    return { success: false, error: "Database error." };
  }
}

export async function createPurchaseOrder(payload: {
  supplierId: string;
  items: { productId: string; quantity: number }[];
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return { success: false, error: "Unauthorized" };
  const tenantId = session.user.tenantId;

  try {
    const result = await db.transaction(async (tx) => {
      // Generate a simple sequential PO Number
      const poNumber = `PO-${Date.now().toString().slice(-6)}`;

      const [newPo] = await tx.insert(purchaseOrders).values({
        tenantId,
        supplierId: payload.supplierId,
        poNumber,
        status: 'SENT',
        orderDate: new Date().toISOString().split('T')[0],
      }).returning({ id: purchaseOrders.id });

      const poItemsData = payload.items.map(item => ({
        poId: newPo.id,
        productId: item.productId,
        orderQuantity: item.quantity
      }));

      await tx.insert(purchaseOrderItems).values(poItemsData);

      return { success: true, poNumber };
    });

    revalidatePath('/inventory/reorder');
    return result;
  } catch (error) {
    console.error("PO Creation Failed:", error);
   return { success: false, error: "Failed to create PO.", poNumber: undefined };
  }
}