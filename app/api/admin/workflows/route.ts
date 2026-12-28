import { NextResponse } from "next/server";
import { transitionWorkflow } from "@/lib/workflow-service";
import { jsonObject } from "@/lib/request-utils";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const body = jsonObject(await request.json().catch(() => null));
    if (!body) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    const result = await transitionWorkflow(String(body.table || ""), String(body.id || ""), String(body.status || ""), body.fields && typeof body.fields === "object" ? body.fields : {});
    return NextResponse.json(result.body, { status: result.status });
  } catch { return NextResponse.json({ error: "Workflow request failed." }, { status: 500 }); }
}
