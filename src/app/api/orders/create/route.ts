import { NextRequest, NextResponse } from "next/server";
import { validateApiKey } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/orders/create
 * Called by EA right after a pending order is created in MT5.
 * Body: {
 *   signalId: string,
 *   mt5Ticket: string,
 *   orderType: "buy_limit" | "buy_stop" | "sell_limit" | "sell_stop",
 *   entryPrice: number,
 *   slPrice: number,
 *   tpPrice: number,
 *   lot?: number
 * }
 */
export async function POST(req: NextRequest) {
  const authError = validateApiKey(req);
  if (authError) return authError;

  let body: {
    signalId?: string;
    mt5Ticket?: string;
    orderType?: string;
    entryPrice?: number;
    slPrice?: number;
    tpPrice?: number;
    lot?: number;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { signalId, mt5Ticket, orderType, entryPrice, slPrice, tpPrice, lot } = body;

  const validOrderTypes = ["buy_limit", "buy_stop", "sell_limit", "sell_stop"];
  if (
    !signalId ||
    !mt5Ticket ||
    !orderType ||
    !validOrderTypes.includes(orderType) ||
    entryPrice === undefined ||
    slPrice === undefined ||
    tpPrice === undefined
  ) {
    return NextResponse.json(
      { error: "Missing or invalid required fields" },
      { status: 400 }
    );
  }

  try {
    const order = await prisma.order.create({
      data: {
        signalId,
        mt5Ticket,
        orderType: orderType as
          | "buy_limit"
          | "buy_stop"
          | "sell_limit"
          | "sell_stop",
        entryPrice,
        slPrice,
        tpPrice,
        lot: lot ?? 0.01,
        status: "pending",
      },
    });

    return NextResponse.json({ orderId: order.id, status: order.status }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to create order", detail: String(err) },
      { status: 500 }
    );
  }
}
