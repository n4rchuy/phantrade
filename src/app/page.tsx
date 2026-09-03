import { prisma } from "@/lib/prisma";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { EquityCurveChart, type EquityPoint } from "@/components/charts/equity-curve-chart";
import { WinLossPieChart, type WinLossData } from "@/components/charts/win-loss-pie-chart";
import { DailyProfitChart, type DailyProfitPoint } from "@/components/charts/daily-profit-chart";

async function getSummary() {
  const closedOrders = await prisma.order.findMany({
    where: { status: "closed" },
    select: { profitLoss: true },
  });

  const totalTrade = closedOrders.length;
  const wins = closedOrders.filter((o) => (o.profitLoss ?? 0) > 0).length;
  const winrate = totalTrade > 0 ? (wins / totalTrade) * 100 : 0;
  const totalProfitLoss = closedOrders.reduce((sum, o) => sum + (o.profitLoss ?? 0), 0);

  return { totalTrade, winrate, totalProfitLoss };
}

async function getWinLossDistribution(): Promise<WinLossData> {
  const closedOrders = await prisma.order.findMany({
    where: { status: "closed" },
    select: { profitLoss: true },
  });

  const wins = closedOrders.filter((o) => (o.profitLoss ?? 0) > 0).length;
  const losses = closedOrders.filter((o) => (o.profitLoss ?? 0) <= 0).length;

  return { wins, losses };
}

async function getEquityCurve(): Promise<EquityPoint[]> {
  const closedOrders = await prisma.order.findMany({
    where: { status: "closed", closeAt: { not: null } },
    select: { closeAt: true, profitLoss: true },
    orderBy: { closeAt: "asc" },
  });

  // Group by calendar day, take the running cumulative equity as of
  // the LAST trade that closed that day — avoids duplicate x-axis labels
  // when multiple trades close on the same date.
  let cumulative = 0;
  const byDay = new Map<string, number>();

  for (const o of closedOrders) {
    cumulative += o.profitLoss ?? 0;
    const dayKey = new Date(o.closeAt!).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
    });
    byDay.set(dayKey, Number(cumulative.toFixed(2)));
  }

  return Array.from(byDay.entries()).map(([date, equity]) => ({ date, equity }));
}

async function getDailyProfit(): Promise<DailyProfitPoint[]> {
  const closedOrders = await prisma.order.findMany({
    where: { status: "closed", closeAt: { not: null } },
    select: { closeAt: true, profitLoss: true },
    orderBy: { closeAt: "asc" },
  });

  const grouped = new Map<string, number>();
  for (const o of closedOrders) {
    const label = new Date(o.closeAt!).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
    });
    grouped.set(label, (grouped.get(label) ?? 0) + (o.profitLoss ?? 0));
  }

  return Array.from(grouped.entries()).map(([date, profit]) => ({
    date,
    profit: Number(profit.toFixed(2)),
  }));
}

export default async function DashboardPage() {
  const { totalTrade, winrate, totalProfitLoss } = await getSummary();
  const equityCurve = await getEquityCurve();
  const winLossData = await getWinLossDistribution();
  const dailyProfit = await getDailyProfit();

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Ringkasan performa trading XAUUSD</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Total Trade</CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-3xl font-semibold">{totalTrade}</span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Winrate</CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-3xl font-semibold">{winrate.toFixed(1)}%</span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Total Profit/Loss</CardTitle>
          </CardHeader>
          <CardContent>
            <span
              className={cn(
                "text-3xl font-semibold",
                totalProfitLoss >= 0 ? "text-success" : "text-destructive"
              )}
            >
              {totalProfitLoss >= 0 ? "+" : ""}
              {totalProfitLoss.toFixed(2)}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Charts (equity curve, win/loss pie, profit per hari) — sub-phase 5.3–5.5 */}
      <Card>
        <CardHeader>
          <CardTitle>Equity Curve</CardTitle>
        </CardHeader>
        <CardContent>
          <EquityCurveChart data={equityCurve} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Distribusi Win/Loss</CardTitle>
        </CardHeader>
        <CardContent>
          <WinLossPieChart data={winLossData} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Profit per Hari</CardTitle>
        </CardHeader>
        <CardContent>
          <DailyProfitChart data={dailyProfit} />
        </CardContent>
      </Card>
    </div>
  );
}
