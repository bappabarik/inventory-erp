// src/db/schema.ts
import { 
  pgTable, 
  uuid, 
  varchar,
  text, 
  decimal,
  numeric, 
  integer,
  date, 
  timestamp, 
  unique, 
  check 
} from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';

// ============================================================================
// 1. TENANCY LAYER
// ============================================================================
export const tenants = pgTable('tenants', {
  id: uuid('id').defaultRandom().primaryKey(),
  businessName: varchar('business_name', { length: 255 }).notNull(),
  gstin: varchar('gstin', { length: 15 }),

  // --- NEW: Tenant Profile Data (For Invoice Printing) ---
  address: text('address'),
  phone: varchar('phone', { length: 20 }),
  email: varchar('email', { length: 255 }),
  dlNumber: varchar('dl_number', { length: 50 }), // Drug License
  bankDetails: text('bank_details'), // For B2B NEFT payments
  
  // --- NEW: SaaS Monetization (Razorpay) ---
  subscriptionStatus: varchar('subscription_status', { length: 20 }).default('TRIAL').notNull(),
  razorpayCustomerId: varchar('razorpay_customer_id', { length: 255 }),
  razorpaySubscriptionId: varchar('razorpay_subscription_id', { length: 255 }),
  subscriptionEndsAt: timestamp('subscription_ends_at'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).unique().notNull(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  // --- NEW: Role-Based Access Control ---
  role: varchar('role', { length: 20 }).default('CASHIER').notNull(), // 'ADMIN', 'MANAGER', 'CASHIER'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================================
// 2. DOUBLE-ENTRY ACCOUNTING LAYER
// ============================================================================
export const accounts = pgTable('accounts', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  accountType: varchar('account_type', { length: 50 }).notNull(), // 'ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const transactions = pgTable('transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id).notNull(),
  partyId: uuid('party_id').references(() => parties.id), 
  referenceType: varchar('reference_type', { length: 50 }), // e.g., 'SALES_INVOICE'
  referenceId: uuid('reference_id'),
  transactionDate: date('transaction_date').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const journalLines = pgTable('journal_lines', {
  id: uuid('id').defaultRandom().primaryKey(),
  transactionId: uuid('transaction_id').references(() => transactions.id, { onDelete: 'cascade' }).notNull(),
  accountId: uuid('account_id').references(() => accounts.id).notNull(),
  debitAmount: decimal('debit_amount', { precision: 15, scale: 2 }).default('0.00').notNull(),
  creditAmount: decimal('credit_amount', { precision: 15, scale: 2 }).default('0.00').notNull(),
}, (table) => ({
  // Ensure non-negative numbers and that debits/credits handle values cleanly
  positiveAmounts: check('positive_amounts', sql`${table.debitAmount} >= 0 AND ${table.creditAmount} >= 0`),
}));

// ============================================================================
// 3. INVENTORY & BATCH LAYER
// ============================================================================
export const products = pgTable('products', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  hsnCode: varchar('hsn_code', { length: 50 }),
  gstRate: decimal('gst_rate', { precision: 5, scale: 2 }).notNull(), // e.g., 18.00
  reorderLevel: integer('reorder_level').default(10).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const productBatches = pgTable('product_batches', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id).notNull(),
  productId: uuid('product_id').references(() => products.id).notNull(),
  batchNumber: varchar('batch_number', { length: 100 }).notNull(),
  mrp: decimal('mrp', { precision: 10, scale: 2 }).notNull(),
  purchasePrice: decimal('purchase_price', { precision: 10, scale: 2 }).notNull(),
  ptr: numeric('ptr', { precision: 10, scale: 2 }), // Price to Retailer (Wholesale)
  pts: numeric('pts', { precision: 10, scale: 2 }), // Price to Stockist (Super Wholesale)
  expiryDate: date('expiry_date').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  // Ensures batch numbers are unique for a specific product inside a tenant business
  tenantProductBatchUnique: unique('tenant_product_batch_unique').on(table.tenantId, table.productId, table.batchNumber),
}));

export const stockMovements = pgTable('stock_movements', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id).notNull(),
  batchId: uuid('batch_id').references(() => productBatches.id).notNull(),
  transactionId: uuid('transaction_id').references(() => transactions.id).notNull(),
  movementType: varchar('movement_type', { length: 50 }).notNull(), // 'IN', 'OUT'
  quantity: decimal('quantity', { precision: 10, scale: 2 }).notNull(), // Positive for entries, negative for sales
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================================
// 4. ORM RELATIONS DEFINITIONS (For cleaner querying)
// ============================================================================
export const transactionRelations = relations(transactions, ({ many }) => ({
  lines: many(journalLines),
  stockMovements: many(stockMovements),
}));

export const journalLinesRelations = relations(journalLines, ({ one }) => ({
  transaction: one(transactions, { fields: [journalLines.transactionId], references: [transactions.id] }),
  account: one(accounts, { fields: [journalLines.accountId], references: [accounts.id] }),
}));

export const productBatchesRelations = relations(productBatches, ({ one, many }) => ({
  product: one(products, { fields: [productBatches.productId], references: [products.id] }),
  movements: many(stockMovements),
}));

// Add this below your existing tables in src/db/schema.ts

export const parties = pgTable('parties', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id).notNull(),
  type: varchar('type', { length: 20 }).notNull(), // 'CUSTOMER' or 'SUPPLIER'
  name: varchar('name', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 20 }),
  email: varchar('email', { length: 255 }),
  gstin: varchar('gstin', { length: 15 }),
  dlNumber: varchar('dl_number', { length: 50 }),
  address: text('address'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});


export const purchaseOrders = pgTable('purchase_orders', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id).notNull(),
  supplierId: uuid('supplier_id').references(() => parties.id).notNull(),
  poNumber: varchar('po_number', { length: 50 }).notNull(),
  status: varchar('status', { length: 20 }).default('DRAFT').notNull(), // DRAFT, SENT, FULFILLED
  orderDate: date('order_date').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const purchaseOrderItems = pgTable('purchase_order_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  poId: uuid('po_id').references(() => purchaseOrders.id).notNull(),
  productId: uuid('product_id').references(() => products.id).notNull(),
  orderQuantity: integer('order_quantity').notNull(),
});


// ============================================================================
// 5. INVOICE & PRINTING LAYER
// ============================================================================
export const salesInvoices = pgTable('sales_invoices', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id).notNull(),
  transactionId: uuid('transaction_id').references(() => transactions.id).notNull(), // Links to accounting
  customerId: uuid('customer_id').references(() => parties.id), // Can be null for Walk-in Cash
  
  invoiceNumber: varchar('invoice_number', { length: 50 }).notNull(),
  paymentMode: varchar('payment_mode', { length: 20 }).notNull(), // 'CASH', 'UPI', 'CREDIT'
  
  // Invoice Totals
  totalAmount: decimal('total_amount', { precision: 15, scale: 2 }).notNull(),
  discountAmount: decimal('discount_amount', { precision: 15, scale: 2 }).default('0.00'),
  taxAmount: decimal('tax_amount', { precision: 15, scale: 2 }).default('0.00'),
  
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const salesInvoiceItems = pgTable('sales_invoice_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  invoiceId: uuid('invoice_id').references(() => salesInvoices.id).notNull(),
  productId: uuid('product_id').references(() => products.id).notNull(),
  batchId: uuid('batch_id').references(() => productBatches.id).notNull(),
  
  // Line Item Math
  quantity: decimal('quantity', { precision: 10, scale: 2 }).notNull(),
  unitPrice: decimal('unit_price', { precision: 10, scale: 2 }).notNull(), 
  discount: decimal('discount', { precision: 10, scale: 2 }).default('0.00'),
  taxAmount: decimal('tax_amount', { precision: 10, scale: 2 }).default('0.00'),
  lineTotal: decimal('line_total', { precision: 15, scale: 2 }).notNull(),
});
