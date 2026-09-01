import { NextRequest, NextResponse } from "next/server";
import { validateApiKey } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/orders/open
 * Called by EA when a pending order gets filled.
 * Updates Order status -> "open" and creates the JournalEntry
 * with all 29 indicator fields (7 indicators x 4 timeframes + spread).
 *
 * Body: {
 *   mt5Ticket: string,
 *   openAt: string (ISO datetime),
 *   spread: number,
 *   ma50: { m1, m5, m30, h4 },
 *   ma200: { m1, m5, m30, h4 },
 *   volume: { m1, m5, m30, h4 },
 *   stochMain: { m1, m5, m30, h4 },
 *   stochSignal: { m1, m5, m30, h4 },
 *   high5c: { m1, m5, m30, h4 },
 *   low5c: { m1, m5, m30, h4 }
 * }
 */

type TfSet = { m1: number; m5: number; m30: number; h4: number };

interface OpenBody {
  mt5Ticket?: string;
  openAt?: string;
  spread?: number;
  ma50?: TfSet;
  ma200?: TfSet;
  volume?: TfSet;
  stochMain?: TfSet;
  stochSignal?: TfSet;
  high5c?: TfSet;
  low5c?: TfSet;
}

function isValidTfSet(tf: unknown): tf is TfSet {
  if (!tf || typeof tf !== "object") return false;
  const t = tf as Record<string, unknown>;
  return (
    typeof t.m1 === "number" &&
    typeof t.m5 === "number" &&
    typeof t.m30 === "number" &&
    typeof t.h4 === "number"
  );
}

export async function POST(req: NextRequest) {
  const authError = validateApiKey(req);
  if (authError) return authError;

  let body: OpenBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { mt5Ticket, openAt, spread, ma50, ma200, volume, stochMain, stochSignal, high5c, low5c } = body;

  if (!mt5Ticket || !openAt || typeof spread !== "number") {
    return NextResponse.json(
      { error: "Missing required fields: mt5Ticket, openAt, spread" },
      { status: 400 }
    );
  }

  const tfSets = { ma50, ma200, volume, stochMain, stochSignal, high5c, low5c };
  for (const [key, val] of Object.entries(tfSets)) {
    if (!isValidTfSet(val)) {
      return NextResponse.json(
        { error: `Missing or invalid indicator set: ${key} (expects { m1, m5, m30, h4 })` },
        { status: 400 }
      );
    }
  }

  const order = await prisma.order.findFirst({ where: { mt5Ticket } });
  if (!order) {
    return NextResponse.json({ error: "Order not found for mt5Ticket" }, { status: 404 });
  }

  try {
    const [updatedOrder, journalEntry] = await prisma.$transaction([
      prisma.order.update({
        where: { id: order.id },
        data: { status: "open", openAt: new Date(openAt) },
      }),
      prisma.journalEntry.create({
        data: {
          orderId: order.id,
          spread,
          ma50M1: ma50!.m1,
          ma50M5: ma50!.m5,
          ma50M30: ma50!.m30,
          ma50H4: ma50!.h4,
          ma200M1: ma200!.m1,
          ma200M5: ma200!.m5,
          ma200M30: ma200!.m30,
          ma200H4: ma200!.h4,
          volumeM1: volume!.m1,
          volumeM5: volume!.m5,
          volumeM30: volume!.m30,
          volumeH4: volume!.h4,
          stochMainM1: stochMain!.m1,
          stochMainM5: stochMain!.m5,
          stochMainM30: stochMain!.m30,
          stochMainH4: stochMain!.h4,
          stochSignalM1: stochSignal!.m1,
          stochSignalM5: stochSignal!.m5,
          stochSignalM30: stochSignal!.m30,
          stochSignalH4: stochSignal!.h4,
          high5cM1: high5c!.m1,
          high5cM5: high5c!.m5,
          high5cM30: high5c!.m30,
          high5cH4: high5c!.h4,
          low5cM1: low5c!.m1,
          low5cM5: low5c!.m5,
          low5cM30: low5c!.m30,
          low5cH4: low5c!.h4,
        },
      }),
    ]);

    return NextResponse.json(
      { orderId: updatedOrder.id, status: updatedOrder.status, journalEntryId: journalEntry.id },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to record order open", detail: String(err) },
      { status: 500 }
    );
  }
}
