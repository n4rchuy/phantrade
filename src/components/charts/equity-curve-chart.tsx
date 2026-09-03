"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export interface EquityPoint {
  date: string;   // formatted label, e.g. "29 Aug"
  equity: number; // cumulative profit/loss up to this point
}

export function EquityCurveChart({ data }: { data: EquityPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-muted-foreground">
        Belum ada data trade yang closed.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={256}>
      <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={12} />
        <YAxis stroke="var(--muted-foreground)" fontSize={12} />
        <Tooltip
          contentStyle={{
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 8,
            color: "var(--card-foreground)",
          }}
          labelFormatter={(label) => `Tanggal: ${label}`}
          formatter={(value) => {
            const num = typeof value === "number" ? value : Number(value ?? 0);
            return [`${num >= 0 ? "+" : ""}${num.toFixed(2)}`, "Total Equity"];
          }}
        />
        <Line
          type="monotone"
          dataKey="equity"
          stroke="var(--primary)"
          strokeWidth={2}
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
