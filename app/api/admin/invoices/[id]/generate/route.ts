import { NextResponse } from "next/server";
import { requireAdminAccess } from "@/lib/admin-core";

export const runtime = "nodejs";

export async function POST() {
  const { allowed } = await requireAdminAccess("finance.manage");
  if (!allowed) return NextResponse.json({ error: "Finance permission required." }, { status: 403, headers: { "Cache-Control": "private, no-store" } });
  return NextResponse.json(
    { error: "Invoice document generation is unavailable until the document function and its authorization are verified." },
    { status: 410, headers: { "Cache-Control": "private, no-store" } },
  );
}
