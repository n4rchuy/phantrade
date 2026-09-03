/**
 * seed.ts — dummy data generator untuk testing Dashboard & Jurnal.
 * BUKAN bagian dari TaskList resmi — cuma alat bantu development.
 *
 * Cara pakai:
 *   npx tsx prisma/seed.ts
 * (kalau tsx belum ada: npm install --save-dev tsx)
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function randomBetween(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function randomIndicatorSet(base: number) {
  return {
    m1: base + randomBetween(-2, 2),
    m5: base + randomBetween(-3, 3),
    m30: base + randomBetween(-5, 5),
    h4: base + randomBetween(-10, 10),
  };
}

async function main() {
  console.log("Seeding dummy data...");

  const now = Date.now();
  const daysBack = 14;

  for (let i = 0; i < 25; i++) {
    const direction = Math.random() > 0.5 ? "BUY" : "SELL";
    const basePrice = 4400 + randomBetween(-50, 50);
    const entryPrice = Number(basePrice.toFixed(2));
    const slPrice = Number(
      (direction === "BUY" ? entryPrice - 5 : entryPrice + 5).toFixed(2)
    );
    const tpPrice = Number(
      (direction === "BUY" ? entryPrice + 8 : entryPrice - 8).toFixed(2)
    );

    const receivedAt = new Date(now - randomBetween(0, daysBack) * 86400000);
    const openAt = new Date(receivedAt.getTime() + randomBetween(1, 10) * 60000);
    const isClosed = Math.random() > 0.15; // ~85% closed, rest still open
    const isWin = Math.random() > 0.4; // ~60% winrate
    const profitLoss = isClosed
      ? Number((isWin ? randomBetween(5, 40) : -randomBetween(5, 25)).toFixed(2))
      : null;
    const closeAt = isClosed
      ? new Date(openAt.getTime() + randomBetween(10, 240) * 60000)
      : null;

    const signal = await prisma.signal.create({
      data: {
        telegramMessageId: `dummy-${i}-${now}`,
        rawMessage: `💝 ZONA ENTRY ${direction} #${i}\n🚀 ${entryPrice}\n❌ SL ${slPrice}\n✅ TP1 : 30 pips\n✅ TP2 : 60 pips`,
        direction,
        entryPrices: [entryPrice],
        sl: slPrice,
        tp1Pips: 30,
        tp2Pips: 60,
        receivedAt,
      },
    });

    const order = await prisma.order.create({
      data: {
        signalId: signal.id,
        mt5Ticket: `${900000 + i}`,
        orderType:
          direction === "BUY"
            ? Math.random() > 0.5
              ? "buy_limit"
              : "buy_stop"
            : Math.random() > 0.5
            ? "sell_limit"
            : "sell_stop",
        entryPrice,
        slPrice,
        tpPrice,
        lot: 0.01,
        status: isClosed ? "closed" : "open",
        openAt,
        closeAt,
        profitLoss,
      },
    });

    await prisma.journalEntry.create({
      data: {
        orderId: order.id,
        spread: Number(randomBetween(1.5, 3.5).toFixed(2)),
        ...flattenIndicatorSets(entryPrice),
      },
    });
  }

  console.log("Seed selesai — 25 dummy Signal + Order + JournalEntry dibuat.");
}

function flattenIndicatorSets(base: number) {
  const ma50 = randomIndicatorSet(base);
  const ma200 = randomIndicatorSet(base);
  const volume = { m1: randomBetween(50, 200), m5: randomBetween(300, 800), m30: randomBetween(2000, 5000), h4: randomBetween(10000, 25000) };
  const stochMain = { m1: randomBetween(10, 90), m5: randomBetween(10, 90), m30: randomBetween(10, 90), h4: randomBetween(10, 90) };
  const stochSignal = { m1: randomBetween(10, 90), m5: randomBetween(10, 90), m30: randomBetween(10, 90), h4: randomBetween(10, 90) };
  const high5c = randomIndicatorSet(base + 3);
  const low5c = randomIndicatorSet(base - 3);

  return {
    ma50M1: ma50.m1, ma50M5: ma50.m5, ma50M30: ma50.m30, ma50H4: ma50.h4,
    ma200M1: ma200.m1, ma200M5: ma200.m5, ma200M30: ma200.m30, ma200H4: ma200.h4,
    volumeM1: volume.m1, volumeM5: volume.m5, volumeM30: volume.m30, volumeH4: volume.h4,
    stochMainM1: stochMain.m1, stochMainM5: stochMain.m5, stochMainM30: stochMain.m30, stochMainH4: stochMain.h4,
    stochSignalM1: stochSignal.m1, stochSignalM5: stochSignal.m5, stochSignalM30: stochSignal.m30, stochSignalH4: stochSignal.h4,
    high5cM1: high5c.m1, high5cM5: high5c.m5, high5cM30: high5c.m30, high5cH4: high5c.h4,
    low5cM1: low5c.m1, low5cM5: low5c.m5, low5cM30: low5c.m30, low5cH4: low5c.h4,
  };
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
