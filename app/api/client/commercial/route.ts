import { NextResponse } from "next/server";
import { getClientOrganizationIds, getPortalAccess } from "@/lib/portal-access";
import { commercialOwnerFilter, commercialRpcError, isCommercialKind, isUuid, parseCommercialResponse } from "@/lib/client-commercial-policy";
import { getCommercialReview } from "@/lib/client-commercial-data";
import { jsonObject } from "@/lib/request-utils";
import { prepareRecordWrite } from "@/lib/workflow-policy";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind");
  const id = url.searchParams.get("id");
  if (!isCommercialKind(kind) || !isUuid(id)) return NextResponse.json({ error: "A valid document is required." }, { status: 400 });
  const result = await getCommercialReview(kind, id);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ data: result.data });
}

export async function POST(request: Request) {
  const body = jsonObject(await request.json().catch(() => null));
  if (!body) return NextResponse.json({ error: "An object request is required." }, { status: 400 });
  const { supabase, user, allowed } = await getPortalAccess();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!allowed) return NextResponse.json({ error: "Account access is unavailable." }, { status: 403 });

  if (body.action === "submit_change_request") {
    const projectId = body.projectId;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (!isUuid(projectId) || !title || title.length > 200 || !description || description.length > 8000 || reason.length > 2000) return NextResponse.json({ error: "Provide a project, title and description within the form limits." }, { status: 400 });
    try {
      const organizations = await getClientOrganizationIds(user.id);
      const { data: project, error: readError } = await supabase.from("projects").select("id").eq("id", projectId).or(commercialOwnerFilter(user.id, organizations)).maybeSingle();
      if (readError) return NextResponse.json({ error: "Project access could not be verified." }, { status: 503 });
      if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
      const payload = prepareRecordWrite("change_requests", { project_id: projectId, title, description, reason: reason || null }, "create", user.id);
      const { data, error } = await supabase.from("change_requests").insert(payload).select("id,title,status,created_at").single();
      if (error) return NextResponse.json({ error: "Unable to submit change request." }, { status: 400 });
      return NextResponse.json({ data }, { status: 201 });
    } catch { return NextResponse.json({ error: "Project access could not be verified." }, { status: 503 }); }
  }

  const parsed = parseCommercialResponse(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const value = parsed.data;
  const { data, error } = await supabase.rpc("meridian_client_commercial", {
    p_kind: value.kind, p_id: value.id, p_action: value.action, p_version: value.version,
    p_note: value.note, p_accept: value.accept,
  });
  if (error) {
    const failure = commercialRpcError(error.code);
    return NextResponse.json({ error: failure.error }, { status: failure.status });
  }
  if (!data) return NextResponse.json({ error: "No response confirmation was received. Reload the document before trying again." }, { status: 503 });
  return NextResponse.json({ data });
}
