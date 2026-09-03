"use client";

import { useMemo, useState } from "react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ArrowUpDown, Download } from "lucide-react";

export interface JurnalRow {
  id: string;
  openAt: string | null; // ISO string
  direction: "BUY" | "SELL";
  orderType: string;
  entryPrice: number;
  slPrice: number;
  tpPrice: number;
  status: string;
  profitLoss: number | null;
  spread: number | null;
}

type SortKey = "openAt" | "profitLoss";
type SortDir = "asc" | "desc";

function formatDate(iso: string | null) {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function JurnalTable({ rows }: { rows: JurnalRow[] }) {
  const [directionFilter, setDirectionFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("openAt");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const statusOptions = useMemo(
    () => ["ALL", ...Array.from(new Set(rows.map((r) => r.status)))],
    [rows]
  );

  const filtered = useMemo(() => {
    let result = rows;
    if (directionFilter !== "ALL") {
      result = result.filter((r) => r.direction === directionFilter);
    }
    if (statusFilter !== "ALL") {
      result = result.filter((r) => r.status === statusFilter);
    }

    result = [...result].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "openAt") {
        const ta = a.openAt ? new Date(a.openAt).getTime() : 0;
        const tb = b.openAt ? new Date(b.openAt).getTime() : 0;
        cmp = ta - tb;
      } else {
        cmp = (a.profitLoss ?? 0) - (b.profitLoss ?? 0);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return result;
  }, [rows, directionFilter, statusFilter, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  function exportCsv() {
    const headers = [
      "Tanggal Open",
      "Arah",
      "Tipe",
      "Entry",
      "SL",
      "TP",
      "Status",
      "Profit/Loss",
      "Spread",
    ];

    const csvRows = filtered.map((r) => [
      formatDate(r.openAt),
      r.direction,
      r.orderType,
      r.entryPrice.toFixed(2),
      r.slPrice.toFixed(2),
      r.tpPrice.toFixed(2),
      r.status,
      r.profitLoss !== null ? r.profitLoss.toFixed(2) : "",
      r.spread !== null ? r.spread.toFixed(2) : "",
    ]);

    const csvContent = [headers, ...csvRows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `phantrade-jurnal-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          <select
            value={directionFilter}
            onChange={(e) => setDirectionFilter(e.target.value)}
            className="bg-secondary border border-border rounded-md px-3 py-1.5 text-sm"
          >
            <option value="ALL">Semua Arah</option>
            <option value="BUY">BUY</option>
            <option value="SELL">SELL</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-secondary border border-border rounded-md px-3 py-1.5 text-sm capitalize"
          >
            {statusOptions.map((s) => (
              <option key={s} value={s} className="capitalize">
                {s === "ALL" ? "Semua Status" : s}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={exportCsv}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead
              className="cursor-pointer select-none"
              onClick={() => toggleSort("openAt")}
            >
              <span className="inline-flex items-center gap-1">
                Tanggal Open <ArrowUpDown className="h-3 w-3" />
              </span>
            </TableHead>
            <TableHead>Arah</TableHead>
            <TableHead>Tipe</TableHead>
            <TableHead>Entry</TableHead>
            <TableHead>SL</TableHead>
            <TableHead>TP</TableHead>
            <TableHead>Status</TableHead>
            <TableHead
              className="cursor-pointer select-none"
              onClick={() => toggleSort("profitLoss")}
            >
              <span className="inline-flex items-center gap-1">
                Profit/Loss <ArrowUpDown className="h-3 w-3" />
              </span>
            </TableHead>
            <TableHead>Spread</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                Tidak ada data yang cocok dengan filter.
              </TableCell>
            </TableRow>
          ) : (
            filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell>{formatDate(r.openAt)}</TableCell>
                <TableCell>{r.direction}</TableCell>
                <TableCell className="capitalize">{r.orderType.replace("_", " ")}</TableCell>
                <TableCell>{r.entryPrice.toFixed(2)}</TableCell>
                <TableCell>{r.slPrice.toFixed(2)}</TableCell>
                <TableCell>{r.tpPrice.toFixed(2)}</TableCell>
                <TableCell className="capitalize">{r.status}</TableCell>
                <TableCell
                  className={cn(
                    r.profitLoss !== null &&
                      (r.profitLoss >= 0 ? "text-success" : "text-destructive")
                  )}
                >
                  {r.profitLoss !== null
                    ? `${r.profitLoss >= 0 ? "+" : ""}${r.profitLoss.toFixed(2)}`
                    : "-"}
                </TableCell>
                <TableCell>{r.spread?.toFixed(2) ?? "-"}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
