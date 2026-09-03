import { prisma } from "@/lib/prisma";
import { JurnalTable, type JurnalRow } from "@/components/jurnal-table";

async function getJournalData(): Promise<JurnalRow[]> {
  const orders = await prisma.order.findMany({
    where: { journalEntry: { isNot: null } },
    include: { signal: true, journalEntry: true },
    orderBy: { openAt: "desc" },
  });

  return orders.map((o) => ({
    id: o.id,
    openAt: o.openAt ? o.openAt.toISOString() : null,
    direction: o.signal.direction,
    orderType: o.orderType,
    entryPrice: o.entryPrice,
    slPrice: o.slPrice,
    tpPrice: o.tpPrice,
    status: o.status,
    profitLoss: o.profitLoss,
    spread: o.journalEntry?.spread ?? null,
  }));
}

export default async function JurnalPage() {
  const rows = await getJournalData();

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Jurnal</h1>
        <p className="text-muted-foreground mt-1">
          Riwayat lengkap order & data indikator saat entry
        </p>
      </div>

      <JurnalTable rows={rows} />
    </div>
  );
}
