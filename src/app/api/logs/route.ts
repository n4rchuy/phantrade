import { NextRequest, NextResponse } from "next/server";
import { validateApiKey } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/logs
 * Called by EA or Python to record a SystemLog entry
 * (e.g. parse errors, edit-on-open-order events, EA errors).
 * Body: {
 *   level: "info" | "warn" | "error",
 *   message: string
 * }
 */
export async function POST(req: NextRequest) {
  const authError = validateApiKey(req);
  if (authError) return authError;

  let body: { level?: string; message?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { level, message } = body;
  const validLevels = ["info", "warn", "error"];

  if (!level || !validLevels.includes(level) || !message) {
    return NextResponse.json(
      { error: "Missing or invalid required fields: level, message" },
      { status: 400 }
    );
  }

  try {
    const log = await prisma.systemLog.create({
      data: { level: level as "info" | "warn" | "error", message },
    });

    return NextResponse.json({ logId: log.id }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to create log", detail: String(err) },
      { status: 500 }
    );
  }
}
