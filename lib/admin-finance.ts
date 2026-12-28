import { requireAdminAccess } from "@/lib/admin-core";

export async function requireFinanceAccess() {
  return requireAdminAccess("finance.manage");
}

export async function getAdminInvoices() {
  const { supabase, allowed } = await requireFinanceAccess();
  if (!allowed) return { ok: false as const, status: 403 as const };
  try {
    const result = await supabase.from("invoices").select("id,invoice_number,client_id,client_organization_id,description,status,total_amount,amount,currency,due_date,issued_at,document_id,payment_mode").order("created_at", { ascending: false }).order("id").limit(50);
    if (result.error) return { ok: false as const, status: 503 as const };
    return { ok: true as const, invoices: result.data ?? [] };
  } catch {
    return { ok: false as const, status: 503 as const };
  }
}

export async function getAdminInvoice(id: string) {
  const { supabase, allowed } = await requireFinanceAccess();
  if (!allowed) return { ok: false as const, status: 403 as const };
  try {
    const invoiceResult = await supabase.from("invoices").select("*").eq("id", id).maybeSingle();
    if (invoiceResult.error) return { ok: false as const, status: 503 as const };
    if (!invoiceResult.data) return { ok: false as const, status: 404 as const };
    const invoice = invoiceResult.data;
    const [itemsResult, paymentsResult, receiptsResult, projectResult] = await Promise.all([
      supabase.from("invoice_items").select("*").eq("invoice_id", id).order("created_at", { ascending: true }).limit(101),
      supabase.from("payments").select("*").eq("invoice_id", id).order("created_at", { ascending: false }).limit(101),
      supabase.from("payment_receipts").select("*").eq("invoice_id", id).order("issued_at", { ascending: false }).limit(101),
      invoice.project_id ? supabase.from("projects").select("id,title,service_type,service_id").eq("id", invoice.project_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
    ]);
    return {
      ok: true as const,
      invoice,
      items: itemsResult.data ?? [],
      payments: paymentsResult.data ?? [],
      receipts: receiptsResult.data ?? [],
      project: projectResult.data,
      itemsUnavailable: Boolean(itemsResult.error) || (itemsResult.data?.length ?? 0) > 100,
      paymentsUnavailable: Boolean(paymentsResult.error) || (paymentsResult.data?.length ?? 0) > 100,
      receiptsUnavailable: Boolean(receiptsResult.error) || (receiptsResult.data?.length ?? 0) > 100,
      projectUnavailable: Boolean(projectResult.error),
    };
  } catch {
    return { ok: false as const, status: 503 as const };
  }
}
