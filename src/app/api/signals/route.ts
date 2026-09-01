import { NextRequest, NextResponse } from "next/server";
import { validateApiKey } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/signals
 * Called by Python parser right after a signal is successfully parsed.
 * Body: {
 *   telegramMessageId: string,
 *   rawMessage: string,
 *   direction: "BUY" | "SELL",
 *   entryPrices: number[],   // 1 item (single price) or 2 items (range: [low, high] or similar)
 *   sl: number,
 *   tp1Pips: number,
 *   tp2Pips: number
 * }
 * Response: { signalId }
 */
export async function POST(req: NextRequest) {
  const authError = validateApiKey(req);
  if (authError) return authError;

  let body: {
    telegramMessageId?: string;
    rawMessage?: string;
    direction?: string;
    entryPrices?: number[];
    sl?: number;
    tp1Pips?: number;
    tp2Pips?: number;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { telegramMessageId, rawMessage, direction, entryPrices, sl, tp1Pips, tp2Pips } = body;

  if (
    !telegramMessageId ||
    !rawMessage ||
    (direction !== "BUY" && direction !== "SELL") ||
    !Array.isArray(entryPrices) ||
    entryPrices.length === 0 ||
    typeof sl !== "number" ||
    typeof tp1Pips !== "number" ||
    typeof tp2Pips !== "number"
  ) {
    return NextResponse.json(
      { error: "Missing or invalid required fields" },
      { status: 400 }
    );
  }

  try {
    const signal = await prisma.signal.create({
      data: {
        telegramMessageId,
        rawMessage,
        direction,
        entryPrices,
        sl,
        tp1Pips,
        tp2Pips,
      },
    });

    return NextResponse.json({ signalId: signal.id }, { status: 201 });
  } catch (err) {
    // Unique constraint violation on telegramMessageId, etc.
    return NextResponse.json(
      { error: "Failed to create signal", detail: String(err) },
      { status: 500 }
    );
  }
}

/**
 * GET /api/signals?telegram_message_id=xxx
 * Called by Python when a MessageEdited event is detected.
 * No auth required — local-only access from Python (see PRD §5.5 / TaskList 2.8).
 * Returns the Signal plus its related Order(s), including order status and mt5Ticket,
 * so Python can decide whether to cancel+recreate (pending) or just log (open).
 */
export async function GET(req: NextRequest) {
  const telegramMessageId = req.nextUrl.searchParams.get("telegram_message_id");

  if (!telegramMessageId) {
    return NextResponse.json(
      { error: "Missing query param: telegram_message_id" },
      { status: 400 }
    );
  }

  const signal = await prisma.signal.findUnique({
    where: { telegramMessageId },
    include: { orders: true },
  });

  if (!signal) {
    return NextResponse.json({ error: "Signal not found" }, { status: 404 });
  }

  return NextResponse.json({
    signalId: signal.id,
    telegramMessageId: signal.telegramMessageId,
    direction: signal.direction,
    entryPrices: signal.entryPrices,
    sl: signal.sl,
    tp1Pips: signal.tp1Pips,
    tp2Pips: signal.tp2Pips,
    receivedAt: signal.receivedAt,
    editedAt: signal.editedAt,
    orders: signal.orders.map((o) => ({
      orderId: o.id,
      mt5Ticket: o.mt5Ticket,
      status: o.status,
      orderType: o.orderType,
      entryPrice: o.entryPrice,
      slPrice: o.slPrice,
      tpPrice: o.tpPrice,
    })),
  });
}
