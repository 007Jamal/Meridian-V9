import { NextResponse } from "next/server";
import { parseRecordWrite } from "@/lib/workflow-policy";
import { updateBusinessRecord } from "@/lib/record-writer";
import { jsonObject } from "@/lib/request-utils";
import { requireAdminAccess } from "@/lib/admin-core";
import { transitionWorkflow } from "@/lib/workflow-service";

export const runtime = "nodejs";
const TABLES = new Set(["employee_records","contractor_engagements","recruitment_openings","recruitment_applicants","leave_records"]);
const TRANSITIONABLE = new Set(["leave_records"]);

export async function GET(request: Request) {
  const { supabase, allowed } = await requireAdminAccess("hr.view"); if (!allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const url = new URL(request.url); const table = url.searchParams.get("table") || "employee_records"; const id = url.searchParams.get("id");
  if (!TABLES.has(table)) return NextResponse.json({ error: "Unsupported resource." }, { status: 400 });
  let q = supabase.from(table).select("*").order("created_at", { ascending: false }); if (id) q = q.eq("id", id);
  const { data, error } = await q; if (error) return NextResponse.json({ error: error.message }, { status: 400 }); return NextResponse.json({ data: id ? data?.[0] ?? null : data });
}
export async function POST(request: Request) {
  const { supabase, user, allowed } = await requireAdminAccess("hr.manage"); if (!allowed || !user) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const body = jsonObject(await request.json().catch(() => null));
  if (!body) return NextResponse.json({ error: "An object request is required." }, { status: 400 }); const table = String(body?.table || ""); if (!TABLES.has(table)) return NextResponse.json({ error: "Unsupported resource." }, { status: 400 });
  const parsed = parseRecordWrite(table, body.payload ?? {}, "create", user.id);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const payload = parsed.payload;
  if (["employee_records","contractor_engagements","recruitment_openings"].includes(table)) payload.created_by = user.id;
  const { data, error } = await supabase.from(table).insert(payload).select("*").single(); if (error) return NextResponse.json({ error: error.message }, { status: 400 }); return NextResponse.json({ data }, { status: 201 });
}
export async function PATCH(request: Request) {
  const body = jsonObject(await request.json().catch(() => null));
  if (!body) return NextResponse.json({ error: "An object request is required." }, { status: 400 }); const table = String(body?.table || ""); const id = String(body?.id || ""); if (!TABLES.has(table) || !id) return NextResponse.json({ error: "table and id are required." }, { status: 400 });
  if (TRANSITIONABLE.has(table) && body.status) { const result = await transitionWorkflow(table, id, String(body.status), body.fields || {}); return NextResponse.json(result.body, { status: result.status }); }
  const { supabase, user, allowed } = await requireAdminAccess("hr.manage"); if (!allowed || !user) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const parsed = parseRecordWrite(table, body.fields ?? {}, "update", user.id);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const changes = parsed.payload;
  const result = await updateBusinessRecord(supabase, table, id, changes);
  return NextResponse.json(result.body, { status: result.status });
}
