import { requireAdminAccess } from "@/lib/admin-core";
import { adminInvoiceItemRecord } from "@/lib/admin-invoice-detail-policy";

export async function requireFinanceAccess() {
  return requireAdminAccess("finance.manage");
}

export async function requireFinanceViewAccess() {
  return requireAdminAccess("finance.view");
}

const adminInvoicePageSize = 50;

export async function getAdminInvoices(page = 1) {
  const { supabase, allowed } = await requireFinanceViewAccess();
  if (!allowed) return { ok: false as const, status: 403 as const };
  try {
    const start = (page - 1) * adminInvoicePageSize;
    const result = await supabase.from("invoices").select("id,invoice_number,client_id,client_organization_id,description,status,total_amount,amount,currency,due_date,issued_at,document_id,payment_mode").order("created_at", { ascending: false }).order("id").range(start, start + adminInvoicePageSize);
    if (result.error) return { ok: false as const, status: 503 as const };
    const rows = result.data ?? [];
    return { ok: true as const, invoices: rows.slice(0, adminInvoicePageSize), hasMore: rows.length > adminInvoicePageSize };
  } catch {
    return { ok: false as const, status: 503 as const };
  }
}

export async function getAdminInvoice(id: string) {
  const { supabase, allowed } = await requireFinanceViewAccess();
  if (!allowed) return { ok: false as const, status: 403 as const };
  try {
    const invoiceResult = await supabase.from("invoices").select("id,invoice_number,client_id,client_organization_id,description,status,amount,total_amount,currency,due_date,issued_at,document_id,payment_mode,billing_name,billing_email,project_id").eq("id", id).maybeSingle();
    if (invoiceResult.error) return { ok: false as const, status: 503 as const };
    if (!invoiceResult.data) return { ok: false as const, status: 404 as const };
    const invoice = invoiceResult.data;
    const [itemsResult, paymentsResult, receiptsResult, projectResult] = await Promise.all([
      supabase.from("invoice_items").select("id,invoice_id,description,quantity,unit_price,tax_amount,line_total").eq("invoice_id", id).order("created_at", { ascending: true }).limit(101),
      supabase.from("payments").select("id,amount,currency,status,paid_at").eq("invoice_id", id).order("created_at", { ascending: false }).limit(101),
      supabase.from("payment_receipts").select("id,receipt_number,amount,currency,status,issued_at,document_id").eq("invoice_id", id).order("issued_at", { ascending: false }).limit(101),
      invoice.project_id ? supabase.from("projects").select("id,title,service_type,service_id").eq("id", invoice.project_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
    ]);
    let items: ReturnType<typeof adminInvoiceItemRecord>[] = [];
    let itemsUnavailable = Boolean(itemsResult.error) || (itemsResult.data?.length ?? 0) > 100;
    if (!itemsUnavailable) {
      try { items = (itemsResult.data ?? []).map(item => adminInvoiceItemRecord(item, id)); }
      catch { itemsUnavailable = true; }
    }
    return {
      ok: true as const,
      invoice,
      items,
      payments: paymentsResult.data ?? [],
      receipts: receiptsResult.data ?? [],
      project: projectResult.data,
      itemsUnavailable,
      paymentsUnavailable: Boolean(paymentsResult.error) || (paymentsResult.data?.length ?? 0) > 100,
      receiptsUnavailable: Boolean(receiptsResult.error) || (receiptsResult.data?.length ?? 0) > 100,
      projectUnavailable: Boolean(projectResult.error),
    };
  } catch {
    return { ok: false as const, status: 503 as const };
  }
}
