import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireAdminAccess } from "@/lib/admin-core";
import { parseProposalDraft, validDraftVersion } from "@/lib/proposal-draft-policy";
import { isUuid } from "@/lib/client-commercial-policy";
import { jsonObject } from "@/lib/request-utils";
import { safeSearch } from "@/lib/admin-query";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireAdminAccess("crm.manage");
  if (!auth.user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Proposal editing permission is required." }, { status: 403 });
  const params = new URL(request.url).searchParams;
  const kind = params.get("lookup");
  const search = params.get("q")?.trim() ?? "";
  if (!["client", "organization"].includes(kind ?? "") || search.length > 100) return NextResponse.json({ error: "Invalid search." }, { status: 400 });
  const pattern = `%${safeSearch(search)}%`;
  const result = kind === "client"
    ? await auth.supabase.from("profiles").select("id,full_name,email").eq("role", "client").eq("employment_status", "active").is("suspended_at", null).ilike("full_name", pattern).order("full_name").limit(20)
    : await auth.supabase.from("client_organizations").select("id,name").eq("status", "active").ilike("name", pattern).order("name").limit(20);
  if (result.error) return NextResponse.json({ error: "Recipients could not be loaded. Try again later." }, { status: 503 });
  const options = (result.data ?? []).map(item => {
    const row = item as unknown as Record<string, string>;
    return { id: row.id, label: kind === "client" ? `${row.full_name || "Client"} (${row.email})` : row.name };
  });
  return NextResponse.json({ options });
}

export async function POST(request: Request) {
  const auth = await requireAdminAccess("crm.manage");
  if (!auth.user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Proposal editing permission is required." }, { status: 403 });
  const parsed = parseProposalDraft(await request.json().catch(() => null), "create");
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const owner = parsed.payload.client_id
    ? await auth.supabase.from("profiles").select("id").eq("id", parsed.payload.client_id).eq("role", "client").eq("employment_status", "active").is("suspended_at", null).maybeSingle()
    : await auth.supabase.from("client_organizations").select("id").eq("id", parsed.payload.organization_id).eq("status", "active").maybeSingle();
  if (owner.error) return NextResponse.json({ error: "Recipient access could not be verified." }, { status: 503 });
  if (!owner.data) return NextResponse.json({ error: "Choose an available client or organization." }, { status: 400 });
  if (parsed.payload.inquiry_id) {
    const inquiry = await auth.supabase.from("inquiries").select("id").eq("id", parsed.payload.inquiry_id).maybeSingle();
    if (inquiry.error) return NextResponse.json({ error: "Source enquiry access could not be verified." }, { status: 503 });
    if (!inquiry.data) return NextResponse.json({ error: "The source enquiry is unavailable. Review it before creating a proposal." }, { status: 400 });
  }
  // References are allocated by the server and never reused by ordinary editing.
  // A shared sequential document allocator remains part of the document engine.
  const payload = { ...parsed.payload, status: "draft", created_by: auth.user.id, proposal_number: `MS-PROP-${randomUUID().toUpperCase()}` };
  const result = await auth.supabase.from("proposals").insert(payload).select("id").single();
  if (result.error) return NextResponse.json({ error: "The draft could not be saved. Check that you still have access and try again." }, { status: result.error.code === "42501" ? 403 : 503 });
  return NextResponse.json({ id: result.data.id }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminAccess("crm.manage");
  if (!auth.user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  if (!auth.allowed) return NextResponse.json({ error: "Proposal editing permission is required." }, { status: 403 });
  const body = jsonObject(await request.json().catch(() => null));
  if (!body || Object.keys(body).some(key => !["id", "expected_version", "fields"].includes(key)) || !isUuid(body.id) || !validDraftVersion(body.expected_version)) return NextResponse.json({ error: "Reload the proposal before saving." }, { status: 400 });
  const parsed = parseProposalDraft(body.fields, "update");
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const result = await auth.supabase.from("proposals").update({ ...parsed.payload, updated_at: new Date().toISOString() })
    .eq("id", body.id).eq("status", "draft").is("issued_at", null).eq("updated_at", body.expected_version).select("id").maybeSingle();
  if (result.error) return NextResponse.json({ error: "The draft could not be saved. Check your access and try again." }, { status: result.error.code === "42501" ? 403 : 503 });
  if (!result.data) return NextResponse.json({ error: "The proposal changed or is no longer an editable draft. Reload it before saving." }, { status: 409 });
  return NextResponse.json({ id: result.data.id });
}
