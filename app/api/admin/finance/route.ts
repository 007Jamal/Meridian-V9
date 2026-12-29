import { NextResponse } from "next/server";
import { requireAdminAccess } from "@/lib/admin-core";

export const runtime = "nodejs";

function unavailable() {
  return NextResponse.json(
    { error: "Generic finance operations are unavailable. Use the scoped review workspaces." },
    { status: 410, headers: { "Cache-Control": "private, no-store" } },
  );
}

async function respond() {
  const { allowed } = await requireAdminAccess("finance.manage");
  if (!allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403, headers: { "Cache-Control": "private, no-store" } });
  return unavailable();
}

export async function GET() { return respond(); }
export async function POST() { return respond(); }
export async function PATCH() { return respond(); }
