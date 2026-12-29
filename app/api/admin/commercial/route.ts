import { NextResponse } from "next/server";
import { adminUnverifiedOperation } from "@/lib/admin-unverified-operation";
import { jsonObject } from "@/lib/request-utils";
import { readBoundedJson } from "@/lib/request-body";

export const runtime = "nodejs";

const permissions: Record<string, string> = {
  proposals: "crm.manage",
  agreements: "crm.manage",
  change_requests: "projects.manage",
  client_activation_records: "clients.manage",
};
const unavailable = "Commercial mutations require verified ownership, version, approval, audit and outbox transactions.";
const privateError = { "Cache-Control": "private, no-store" };
const MAX_REQUEST_BYTES = 1024;

function denied(table: string) {
  return permissions[table]
    ? adminUnverifiedOperation(permissions[table], unavailable)
    : Promise.resolve(NextResponse.json({ error: "Unsupported resource." }, { status: 400, headers: privateError }));
}

export async function GET(request: Request) {
  const table = new URL(request.url).searchParams.get("table") || "proposals";
  return denied(table);
}

export async function POST(request: Request) {
  const parsed = await readBoundedJson(request, MAX_REQUEST_BYTES);
  if (!parsed.ok) return NextResponse.json({ error: "Invalid request." }, { status: parsed.status, headers: privateError });
  const body = jsonObject(parsed.value);
  if (!body) return NextResponse.json({ error: "An object request is required." }, { status: 400, headers: privateError });
  return denied(typeof body.table === "string" ? body.table : "");
}

export async function PATCH(request: Request) {
  const parsed = await readBoundedJson(request, MAX_REQUEST_BYTES);
  if (!parsed.ok) return NextResponse.json({ error: "Invalid request." }, { status: parsed.status, headers: privateError });
  const body = jsonObject(parsed.value);
  if (!body) return NextResponse.json({ error: "An object request is required." }, { status: 400, headers: privateError });
  return denied(typeof body.table === "string" ? body.table : "");
}
