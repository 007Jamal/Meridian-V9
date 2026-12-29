import { NextResponse } from "next/server";
import { transitionWorkflow } from "@/lib/workflow-service";
import { jsonObject } from "@/lib/request-utils";
import { requireAdminAccess } from "@/lib/admin-core";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const body = jsonObject(await request.json().catch(() => null));
    if (!body) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    const table = String(body.table || "");
    if (["invoices", "expenses", "financial_adjustments", "refunds"].includes(table)) {
      const auth = await requireAdminAccess("finance.manage");
      if (!auth.user) return NextResponse.json({ error: "Authentication required." }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
      if (!auth.allowed) return NextResponse.json({ error: "Forbidden." }, { status: 403, headers: { "Cache-Control": "private, no-store" } });
      return NextResponse.json({ error: "Finance state changes require a verified dedicated workflow." }, { status: 410, headers: { "Cache-Control": "private, no-store" } });
    }
    const result = await transitionWorkflow(table, String(body.id || ""), String(body.status || ""), body.fields && typeof body.fields === "object" ? body.fields : {});
    return NextResponse.json(result.body, { status: result.status });
  } catch { return NextResponse.json({ error: "Workflow request failed." }, { status: 500 }); }
}
