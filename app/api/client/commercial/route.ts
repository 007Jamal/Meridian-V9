import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
const ACTIONS: Record<string, { table: string; statuses: string[] }> = {
  accept_proposal: { table: "proposals", statuses: ["accepted"] },
  request_proposal_changes: { table: "proposals", statuses: ["changes_requested"] },
  decline_proposal: { table: "proposals", statuses: ["declined"] },
  accept_agreement: { table: "agreements", statuses: ["accepted"] },
  request_agreement_revision: { table: "agreements", statuses: ["questions", "revision"] },
  decline_agreement: { table: "agreements", statuses: ["declined"] },
};

export async function POST(request: Request) {
  const body = await request.json();
  const requestedAction = String(body?.action || "");
  if (requestedAction === "submit_change_request") {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const projectId = String(body?.projectId || "");
    const title = typeof body?.title === "string" ? body.title.trim().slice(0, 200) : "";
    const description = typeof body?.description === "string" ? body.description.trim().slice(0, 8000) : "";
    if (!projectId || !title || !description) return NextResponse.json({ error: "projectId, title and description are required." }, { status: 400 });
    const { data: project } = await supabase.from("projects").select("id,client_id").eq("id", projectId).maybeSingle();
    if (!project || project.client_id !== user.id) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    const { data, error } = await supabase.from("change_requests").insert({ project_id: projectId, requested_by: user.id, title, description, reason: typeof body?.reason === "string" ? body.reason.trim().slice(0, 2000) : null, status: "submitted" }).select("*").single();
    if (error) return NextResponse.json({ error: "Unable to submit change request." }, { status: 400 });
    return NextResponse.json({ data }, { status: 201 });
  }

  const action = ACTIONS[requestedAction];
  const id = String(body?.id || "");
  if (!action || !id) return NextResponse.json({ error: "Valid action and id are required." }, { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { data: record } = await supabase.from(action.table).select("id,client_id,status").eq("id", id).maybeSingle();
  if (!record || record.client_id !== user.id) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  const next = String(body.status || action.statuses[0]);
  if (!action.statuses.includes(next)) return NextResponse.json({ error: "Invalid client action." }, { status: 400 });
  const extra: Record<string, unknown> = body.note ? { client_response_note: String(body.note).slice(0, 4000) } : {};
  if (action.table === "agreements" && next === "accepted") { extra.accepted_by = user.id; extra.accepted_at = new Date().toISOString(); }
  if (action.table === "agreements" && next === "declined") extra.declined_at = new Date().toISOString();
  const { data, error } = await supabase.from(action.table).update({ status: next, ...extra }).eq("id", id).eq("client_id", user.id).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ data });
}
