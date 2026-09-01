import { NextRequest, NextResponse } from "next/server";

/**
 * Validates the `x-api-key` header against API_SECRET_KEY env var.
 * Returns a NextResponse (401) if invalid, or null if valid.
 */
export function validateApiKey(req: NextRequest): NextResponse | null {
  const key = req.headers.get("x-api-key");
  const secret = process.env.API_SECRET_KEY;

  if (!secret) {
    // Misconfiguration — fail closed
    return NextResponse.json(
      { error: "Server misconfigured: API_SECRET_KEY not set" },
      { status: 500 }
    );
  }

  if (!key || key !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return null;
}
