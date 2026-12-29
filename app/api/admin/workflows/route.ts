import { NextResponse } from "next/server";
import { adminUnverifiedOperation } from "@/lib/admin-unverified-operation";
import { jsonObject } from "@/lib/request-utils";
import { readBoundedJson } from "@/lib/request-body";

export const runtime = "nodejs";

const permissionByTable: Record<string, string> = {
  inquiries: "crm.manage",
  proposals: "crm.manage",
  agreements: "crm.manage",
  projects: "projects.edit",
  change_requests: "projects.manage",
  support_cases: "clients.manage",
  client_activation_records: "clients.manage",
  permission_requests: "permissions.approve",
  invoices: "finance.manage",
  expenses: "finance.manage",
  financial_adjustments: "finance.manage",
  refunds: "finance.manage",
  leave_records: "hr.manage",
};
const unavailable = "Generic workflow transitions are unavailable until a dedicated state, approval, audit and outbox transaction is verified.";
const privateError = { "Cache-Control": "private, no-store" };
const MAX_REQUEST_BYTES = 1024;

export async function POST(request: Request) {
  const parsed = await readBoundedJson(request, MAX_REQUEST_BYTES);
  if (!parsed.ok) return NextResponse.json({ error: "Invalid request." }, { status: parsed.status, headers: privateError });
  const body = jsonObject(parsed.value);
  if (!body) return NextResponse.json({ error: "Invalid request." }, { status: 400, headers: privateError });
  const table = typeof body.table === "string" ? body.table : "";
  const permission = permissionByTable[table];
  if (!permission) return NextResponse.json({ error: "Unsupported workflow." }, { status: 400, headers: privateError });
  return adminUnverifiedOperation(permission, unavailable);
}
