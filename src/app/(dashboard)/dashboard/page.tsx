// src/app/dashboard/page.tsx
import { getDashboardMetrics } from '@/actions/dashboard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { IndianRupee, FileText, AlertTriangle, Package } from 'lucide-react';

// Make this a Server Component so it fetches data on page load securely
export default async function DashboardPage() {
  const metricsRes = await getDashboardMetrics();
  
  if (!metricsRes.success || !metricsRes.data) {
    return <div className="p-10 text-red-500">Failed to load dashboard data.</div>;
  }

  const { todayRevenue, todayInvoices, expiringStock } = metricsRes.data;

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 bg-slate-50 min-h-screen">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
          <p className="text-slate-500 mt-1">Your business performance for today.</p>
        </div>
      </div>

      {/* Top Metric Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Revenue</CardTitle>
            <IndianRupee className="h-4 w-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{todayRevenue.toFixed(2)}</div>
            <p className="text-xs text-slate-500 mt-1">Gross sales across all invoices</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Invoices Generated</CardTitle>
            <FileText className="h-4 w-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todayInvoices}</div>
            <p className="text-xs text-slate-500 mt-1">Total sales receipts today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-amber-600">Expiring Soon</CardTitle>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{expiringStock.length} Batches</div>
            <p className="text-xs text-slate-500 mt-1">Expiring within 90 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Status</CardTitle>
            <Package className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">Online</div>
            <p className="text-xs text-slate-500 mt-1">Ledger syncing active</p>
          </CardContent>
        </Card>
      </div>

      {/* Critical Alerts / Data Tables */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Expiring Batch Alerts (FIFO Priority)</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Remaining Qty</TableHead>
                  <TableHead className="text-right">Expiry Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expiringStock.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-slate-500 py-6">
                      No stock expiring in the next 90 days.
                    </TableCell>
                  </TableRow>
                ) : (
                  expiringStock.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{item.productName}</TableCell>
                      <TableCell className="text-slate-500">{item.batchNumber}</TableCell>
                      <TableCell>{item.remainingQty}</TableCell>
                      <TableCell className="text-right text-red-600 font-medium">
                        {item.expiryDate}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}