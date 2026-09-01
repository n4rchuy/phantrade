import { NextRequest, NextResponse } from "next/server";
import { validateApiKey } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/orders/close
 * Called by EA when an open order closes (TP/SL/manual hit).
 * Body: {
 *   mt5Ticket: string,
 *   closeAt: string (ISO datetime),
 *   profitLoss: number
 * }
 */
export async function POST(req: NextRequest) {
  const authError = validateApiKey(req);
  if (authError) return authError;

  let body: { mt5Ticket?: string; closeAt?: string; profitLoss?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { mt5Ticket, closeAt, profitLoss } = body;

  if (!mt5Ticket || !closeAt || typeof profitLoss !== "number") {
    return NextResponse.json(
      { error: "Missing required fields: mt5Ticket, closeAt, profitLoss" },
      { status: 400 }
    );
  }

  const order = await prisma.order.findFirst({ where: { mt5Ticket } });
  if (!order) {
    return NextResponse.json({ error: "Order not found for mt5Ticket" }, { status: 404 });
  }

  try {
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "closed",
        closeAt: new Date(closeAt),
        profitLoss,
      },
    });

    return NextResponse.json(
      { orderId: updated.id, status: updated.status, profitLoss: updated.profitLoss },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to close order", detail: String(err) },
      { status: 500 }
    );
  }
}
