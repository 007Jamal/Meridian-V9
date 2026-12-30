import { NextResponse } from "next/server";
import { loadPaymentReturn } from "@/lib/portal-overview-data";
import { paymentReference } from "@/lib/portal-overview-policy";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const values = new URL(request.url).searchParams.getAll("reference");
  const reference = values.length === 1 ? paymentReference(values[0]) : null;
  const headers = { "Cache-Control": "private, no-store" };
  if (!reference) return NextResponse.json({ error: "Invalid payment reference." }, { status: 400, headers });
  const result = await loadPaymentReturn(reference);
  if (!result.ok) return NextResponse.json({ error: "Payment status unavailable." }, { status: result.status, headers });
  return NextResponse.json({ status: result.status, invoiceId: result.invoiceId }, { headers });
}
