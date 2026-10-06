import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
const permissionFor = (method: string, action?: string) => method === "POST" ? "tasks.create" : action === "assign" ? "tasks.assign" : action === "complete" ? "tasks.complete" : "projects.edit";

async function auth(permission: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, allowed: false };
  const { data: profile } = await supabase.from("profiles").select("role,employment_status").eq("id", user.id).maybeSingle();
  if (!profile || profile.employment_status !== "active") return { supabase, user, allowed: false };
  if (["founder", "ceo"].includes(profile.role)) return { supabase, user, allowed: true };
  const [role, grant] = await Promise.all([
    supabase.from("role_permissions").select("permission_key").eq("role_key", profile.role).eq("permission_key", permission).maybeSingle(),
    supabase.from("permission_grants").select("id").eq("user_id", user.id).eq("permission_key", permission).eq("scope_type", "global").is("revoked_at", null).or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`).maybeSingle()
  ]);
  return { supabase, user, allowed: Boolean(role.data || grant.data) };
}

export async function POST(request: Request) {
  const a = await auth("tasks.create");
  if (!a.allowed || !a.user) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body?.project_id || !body?.milestone_id || !body?.title) return NextResponse.json({ error: "project_id, milestone_id and title are required." }, { status: 400 });
  const payload = {
    project_id: String(body.project_id), milestone_id: String(body.milestone_id), title: String(body.title).slice(0, 200),
    client_facing_title: body.client_facing_title ? String(body.client_facing_title).slice(0, 200) : null,
    description: body.description ? String(body.description).slice(0, 5000) : null,
    status: body.status ? String(body.status) : "todo", priority: body.priority ? String(body.priority) : "normal",
    visibility: body.visibility ? String(body.visibility) : "internal", assigned_to: body.assigned_to ? String(body.assigned_to) : null,
    due_date: body.due_date ? String(body.due_date) : null, order_index: Number(body.order_index ?? 0), created_by: a.user.id
  };
  const { data, error } = await a.supabase.from("project_tasks").insert(payload).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to create task." }, { status: 400 });
  return NextResponse.json({ data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body?.id) return NextResponse.json({ error: "Task id is required." }, { status: 400 });
  const action = body.action ? String(body.action) : "edit";
  const a = await auth(permissionFor("PATCH", action));
  if (!a.allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const patch: Record<string, unknown> = {};
  if (action === "assign") { if (!body.assigned_to) return NextResponse.json({ error: "assigned_to is required." }, { status: 400 }); patch.assigned_to = String(body.assigned_to); }
  else if (action === "complete") { patch.status = "completed"; patch.completed_at = new Date().toISOString(); }
  else {
    for (const key of ["title","client_facing_title","description","status","priority","visibility","assigned_to","due_date","order_index"]) if (key in body) patch[key] = body[key] === null ? null : String(body[key]);
    if ("order_index" in body) patch.order_index = Number(body.order_index);
  }
  const { data, error } = await a.supabase.from("project_tasks").update(patch).eq("id", String(body.id)).select("*").single();
  if (error) return NextResponse.json({ error: "Unable to update task." }, { status: 400 });
  return NextResponse.json({ data });
}
