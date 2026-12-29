import { NextResponse } from "next/server";
import { requireAdminAccess } from "@/lib/admin-core";
import { safeSearch } from "@/lib/admin-query";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireAdminAccess("crm.manage");
  const headers = { "Cache-Control": "private, no-store" };
  if (!auth.user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401, headers });
  if (!auth.allowed) return NextResponse.json({ error: "Proposal editing permission is required." }, { status: 403, headers });
  const params = new URL(request.url).searchParams;
  const kind = params.get("lookup");
  const search = params.get("q")?.trim() ?? "";
  if (!["client", "organization"].includes(kind ?? "") || search.length > 100) return NextResponse.json({ error: "Invalid search." }, { status: 400, headers });
  const pattern = `%${safeSearch(search)}%`;
  const result = kind === "client"
    ? await auth.supabase.from("profiles").select("id,full_name,email").eq("role", "client").eq("employment_status", "active").is("suspended_at", null).ilike("full_name", pattern).order("full_name").limit(20)
    : await auth.supabase.from("client_organizations").select("id,name").eq("status", "active").ilike("name", pattern).order("name").limit(20);
  if (result.error) return NextResponse.json({ error: "Recipients could not be loaded. Try again later." }, { status: 503, headers });
  const options = (result.data ?? []).map(item => {
    const row = item as unknown as Record<string, string>;
    return { id: row.id, label: kind === "client" ? `${row.full_name || "Client"} (${row.email})` : row.name };
  });
  return NextResponse.json({ options }, { headers });
}

async function persistenceUnavailable() {
  const auth = await requireAdminAccess("crm.manage");
  const headers = { "Cache-Control": "private, no-store" };
  if (!auth.user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401, headers });
  if (!auth.allowed) return NextResponse.json({ error: "Proposal editing permission is required." }, { status: 403, headers });
  return NextResponse.json({ error: "Proposal draft persistence is unavailable until the schema, grants, RLS, numbering and audit workflow are verified." }, { status: 410, headers });
}

export async function POST() { return persistenceUnavailable(); }
export async function PATCH() { return persistenceUnavailable(); }
