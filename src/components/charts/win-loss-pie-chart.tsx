"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

export interface WinLossData {
  wins: number;
  losses: number;
}

const COLORS = {
  win: "var(--success)",
  loss: "var(--destructive)",
};

export function WinLossPieChart({ data }: { data: WinLossData }) {
  const total = data.wins + data.losses;

  if (total === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-muted-foreground">
        Belum ada data trade yang closed.
      </div>
    );
  }

  const chartData = [
    { name: "Win", value: data.wins, color: COLORS.win },
    { name: "Loss", value: data.losses, color: COLORS.loss },
  ].filter((d) => d.value > 0);

  return (
    <ResponsiveContainer width="100%" height={256}>
      <PieChart>
        <Pie
          data={chartData}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={90}
          paddingAngle={2}
        >
          {chartData.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 8,
            color: "var(--card-foreground)",
          }}
        />
        <Legend
          wrapperStyle={{ fontSize: 13, color: "var(--muted-foreground)" }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
