import { NextResponse } from "next/server";
import { requireAdminAccess } from "@/lib/admin-core";

export const runtime = "nodejs";
const TABLES = new Set(["milestones","project_tasks","project_members","project_updates"]);
const PERMISSION = "projects.edit";

export async function GET(request: Request) {
  const { supabase, allowed } = await requireAdminAccess("projects.view");
  if (!allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const url = new URL(request.url); const table = url.searchParams.get("table") || "milestones"; const projectId = url.searchParams.get("project_id");
  if (!TABLES.has(table)) return NextResponse.json({ error: "Unsupported resource." }, { status: 400 });
  let q = supabase.from(table).select("*").order("created_at", { ascending: false });
  if (projectId) q = q.eq("project_id", projectId);
  const { data, error } = await q; if (error) return NextResponse.json({ error: error.message }, { status: 400 }); return NextResponse.json({ data });
}

export async function POST(request: Request) {
  const { supabase, user, allowed } = await requireAdminAccess(PERMISSION);
  if (!allowed || !user) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const body = await request.json(); const table = String(body?.table || ""); if (!TABLES.has(table)) return NextResponse.json({ error: "Unsupported resource." }, { status: 400 });
  const payload = { ...(body.payload || {}) }; if (["project_tasks","project_updates"].includes(table)) payload.created_by = user.id;
  const { data, error } = await supabase.from(table).insert(payload).select("*").single(); if (error) return NextResponse.json({ error: error.message }, { status: 400 }); return NextResponse.json({ data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { supabase, allowed } = await requireAdminAccess(PERMISSION); if (!allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const body = await request.json(); const table = String(body?.table || ""); const id = String(body?.id || ""); if (!TABLES.has(table) || !id) return NextResponse.json({ error: "table and id are required." }, { status: 400 });
  const changes = { ...(body.fields || {}) }; delete changes.id; delete changes.created_at;
  const { data, error } = await supabase.from(table).update(changes).eq("id", id).select("*").single(); if (error) return NextResponse.json({ error: error.message }, { status: 400 }); return NextResponse.json({ data });
}

export async function DELETE(request: Request) {
  const { supabase, allowed } = await requireAdminAccess(PERMISSION); if (!allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const url = new URL(request.url); const table = url.searchParams.get("table") || "project_tasks"; const id = url.searchParams.get("id");
  if (table !== "project_tasks" || !id) return NextResponse.json({ error: "Only tasks may be deleted and id is required." }, { status: 400 });
  const { error } = await supabase.from(table).delete().eq("id", id); if (error) return NextResponse.json({ error: error.message }, { status: 400 }); return NextResponse.json({ ok: true });
}
