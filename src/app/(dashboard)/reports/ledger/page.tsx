// src/app/reports/ledger/page.tsx
"use client";

import { useEffect, useState } from "react";
import { getGeneralLedger } from "@/actions/ledger";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Loader2, Search, BookText, ArrowRightLeft } from "lucide-react";

type LedgerEntry = {
  id: string;
  date: string;
  referenceType: string | null;
  transactionId: string;
  accountName: string;
  accountType: string;
  partyName: string | null;
  debit: string;
  credit: string;
};

export default function GeneralLedgerPage() {
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const fetchLedger = async () => {
      const res = await getGeneralLedger();
      if (res.success && res.data) {
        setEntries(res.data);
      }
      setIsLoading(false);
    };
    fetchLedger();
  }, []);

  // Client-side filtering
  const filteredEntries = entries.filter(
    (entry) =>
      entry.accountName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (entry.referenceType &&
        entry.referenceType.toLowerCase().includes(searchTerm.toLowerCase())) || // <-- Safe check added
      (entry.partyName &&
        entry.partyName.toLowerCase().includes(searchTerm.toLowerCase())),
  );

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 bg-slate-50 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Master General Ledger
          </h1>
          <p className="text-slate-500 mt-1">
            A chronological record of every financial movement across all
            accounts.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Input
            placeholder="Search accounts, parties, or types..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 h-10"
          />
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center items-center h-64 text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-900">
                <TableRow className="hover:bg-slate-900">
                  <TableHead className="text-slate-300 font-semibold w-30">
                    Date
                  </TableHead>
                  <TableHead className="text-slate-300 font-semibold">
                    Ref Type
                  </TableHead>
                  <TableHead className="text-slate-300 font-semibold">
                    Ledger Account
                  </TableHead>
                  <TableHead className="text-slate-300 font-semibold">
                    Party
                  </TableHead>
                  <TableHead className="text-right text-slate-300 font-semibold">
                    Debit (₹)
                  </TableHead>
                  <TableHead className="text-right text-slate-300 font-semibold">
                    Credit (₹)
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEntries.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="text-center text-slate-500 py-12"
                    >
                      <BookText className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                      No ledger entries found matching your search.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredEntries.map((entry) => (
                    <TableRow key={entry.id} className="hover:bg-slate-50">
                      <TableCell className="font-medium whitespace-nowrap text-slate-600">
                        {entry.date}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <ArrowRightLeft className="h-3 w-3 text-slate-400" />
                          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                            {(entry.referenceType ?? "TRANSACTION").replace(
                              "_",
                              " ",
                            )}{" "}
                            {/* <-- Fallback added */}
                          </span>
                        </div>
                        <div
                          className="text-[10px] text-slate-400 font-mono mt-1"
                          title={entry.transactionId}
                        >
                          {entry.transactionId.split("-")[0]}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-slate-900">
                          {entry.accountName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {entry.accountType}
                        </div>
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {entry.partyName || (
                          <span className="text-slate-400 italic">N/A</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium text-blue-600">
                        {Number(entry.debit) > 0
                          ? Number(entry.debit).toFixed(2)
                          : "-"}
                      </TableCell>
                      <TableCell className="text-right font-medium text-slate-600">
                        {Number(entry.credit) > 0
                          ? Number(entry.credit).toFixed(2)
                          : "-"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
