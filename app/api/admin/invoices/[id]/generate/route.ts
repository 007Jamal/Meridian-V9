import { NextResponse } from "next/server";
import { requireAdminAccess } from "@/lib/admin-core";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user, allowed } = await requireAdminAccess("finance.manage");
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!allowed) return NextResponse.json({ error: "Finance permission required" }, { status: 403 });

  const { data: session } = await supabase.auth.getSession();
  const token = session.session?.access_token;
  if (!token) return NextResponse.json({ error: "Session unavailable" }, { status: 401 });

  const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/generate-invoice-document`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ invoice_id: id }),
  });
  const body = await response.json().catch(() => ({ error: "Invoice generation failed" }));
  return NextResponse.json(body, { status: response.status });
}
