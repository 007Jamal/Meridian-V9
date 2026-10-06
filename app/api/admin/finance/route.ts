import { NextResponse } from "next/server";
import { requireAdminAccess } from "@/lib/admin-core";
import { transitionWorkflow } from "@/lib/workflow-service";

export const runtime = "nodejs";
const TABLES = new Set(["invoices","invoice_items","expenses","financial_adjustments","refunds","tax_records"]);
export async function GET(request: Request) {
  const { supabase, allowed } = await requireAdminAccess("finance.manage");
  if (!allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const url = new URL(request.url); const table = url.searchParams.get("table") || "invoices"; const id = url.searchParams.get("id");
  if (!TABLES.has(table)) return NextResponse.json({ error: "Unsupported resource." }, { status: 400 });
  let q = supabase.from(table).select("*").order("created_at", { ascending: false }); if (id) q = q.eq("id", id);
  const { data, error } = await q; if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ data: id ? data?.[0] ?? null : data });
}
export async function POST(request: Request) {
  const { supabase, user, allowed } = await requireAdminAccess("finance.manage");
  if (!allowed || !user) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const body = await request.json(); const table = String(body?.table || ""); if (!TABLES.has(table)) return NextResponse.json({ error: "Unsupported resource." }, { status: 400 });
  const payload = { ...(body.payload || {}) };
  if (["expenses","financial_adjustments","refunds"].includes(table)) payload.requested_by = user.id;
  const { data, error } = await supabase.from(table).insert(payload).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 }); return NextResponse.json({ data }, { status: 201 });
}
export async function PATCH(request: Request) {
  const body = await request.json(); const table = String(body?.table || ""); const id = String(body?.id || "");
  if (!TABLES.has(table) || !id) return NextResponse.json({ error: "table and id are required." }, { status: 400 });
  if (body.status) { const result = await transitionWorkflow(table, id, String(body.status), body.fields || {}); return NextResponse.json(result.body, { status: result.status }); }
  const { supabase, allowed } = await requireAdminAccess("finance.manage"); if (!allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const changes = { ...(body.fields || {}) }; delete changes.id; delete changes.created_at;
  const { data, error } = await supabase.from(table).update(changes).eq("id", id).select("*").single(); if (error) return NextResponse.json({ error: error.message }, { status: 400 }); return NextResponse.json({ data });
}
