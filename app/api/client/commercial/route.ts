import { NextResponse } from "next/server";
import { getPortalAccess } from "@/lib/portal-access";
import { isCommercialKind, isUuid } from "@/lib/client-commercial-policy";
import { getCommercialReview } from "@/lib/client-commercial-data";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind");
  const id = url.searchParams.get("id");
  if (!isCommercialKind(kind) || !isUuid(id)) return NextResponse.json({ error: "A valid document is required." }, { status: 400, headers });
  const result = await getCommercialReview(kind, id);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status, headers });
  return NextResponse.json({ data: result.data }, { headers });
}

export async function POST() {
  const { user, allowed } = await getPortalAccess();
  const headers = { "Cache-Control": "private, no-store" };
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401, headers });
  if (!allowed) return NextResponse.json({ error: "Account access is unavailable." }, { status: 403, headers });
  return NextResponse.json({ error: "Commercial responses are unavailable until the exact-version transaction, authorization, legal acceptance and audit workflow are verified." }, { status: 410, headers });
}
