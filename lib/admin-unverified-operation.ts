import { NextResponse } from "next/server";
import { requireAdminAccess } from "@/lib/admin-core";
import { createClient } from "@/lib/supabase/server";

/** Keep routes permission-gated while their database/provider contracts remain unverified. */
export async function adminUnverifiedOperation(permission: string, message: string) {
  const auth = await requireAdminAccess(permission);
  const headers = { "Cache-Control": "private, no-store" };
  if (!auth.user) return NextResponse.json({ error: "Authentication required." }, { status: 401, headers });
  if (!auth.allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403, headers });
  return NextResponse.json({ error: message }, { status: 410, headers });
}

/** Keep authenticated user endpoints closed while their mutation contract is pending. */
export async function userUnverifiedOperation(message: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const headers = { "Cache-Control": "private, no-store" };
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401, headers });
  return NextResponse.json({ error: message }, { status: 410, headers });
}
