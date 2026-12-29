import { NextResponse } from "next/server";
import { requireAdminAccess } from "@/lib/admin-core";

/** Keep routes permission-gated while their database/provider contracts remain unverified. */
export async function adminUnverifiedOperation(permission: string, message: string) {
  const auth = await requireAdminAccess(permission);
  const headers = { "Cache-Control": "private, no-store" };
  if (!auth.user) return NextResponse.json({ error: "Authentication required." }, { status: 401, headers });
  if (!auth.allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403, headers });
  return NextResponse.json({ error: message }, { status: 410, headers });
}
