import { NextResponse } from "next/server";
import { parseRecordWrite } from "@/lib/workflow-policy";
import { updateBusinessRecord } from "@/lib/record-writer";
import { jsonObject } from "@/lib/request-utils";
import { requireAdminAccess } from "@/lib/admin-core";
import { transitionWorkflow } from "@/lib/workflow-service";

export const runtime = "nodejs";
export async function GET(request: Request) {
  const { supabase, allowed } = await requireAdminAccess("clients.manage");
  if (!allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const url = new URL(request.url); const id = url.searchParams.get("id");
  let q = supabase.from("support_cases").select("*").order("updated_at", { ascending: false });
  if (id) q = q.eq("id", id);
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ data: id ? data?.[0] ?? null : data });
}
export async function POST(request: Request) {
  const { supabase, user, allowed } = await requireAdminAccess("clients.manage");
  if (!allowed || !user) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const body = jsonObject(await request.json().catch(() => null));
  if (!body) return NextResponse.json({ error: "An object request is required." }, { status: 400 });
  if (!body?.title) return NextResponse.json({ error: "title is required." }, { status: 400 });
  const parsed = parseRecordWrite("support_cases", body, "create", user.id);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const payload = parsed.payload;
  const { data, error } = await supabase.from("support_cases").insert(payload).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ data }, { status: 201 });
}
export async function PATCH(request: Request) {
  const body = jsonObject(await request.json().catch(() => null));
  if (!body) return NextResponse.json({ error: "An object request is required." }, { status: 400 }); const id = String(body?.id || "");
  if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });
  if (body.status) { const result = await transitionWorkflow("support_cases", id, String(body.status), body.fields || {}); return NextResponse.json(result.body, { status: result.status }); }
  const { supabase, user, allowed } = await requireAdminAccess("clients.manage");
  if (!allowed || !user) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const parsed = parseRecordWrite("support_cases", body.fields ?? {}, "update", user.id);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const changes = parsed.payload;
  const result = await updateBusinessRecord(supabase, "support_cases", id, changes);
  return NextResponse.json(result.body, { status: result.status });
}
