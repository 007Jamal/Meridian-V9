import { requireAdminAccess } from "@/lib/admin-core";

export async function requireFinanceAccess() {
  return requireAdminAccess("finance.manage");
}

export async function getAdminInvoices() {
  const { supabase, allowed } = await requireFinanceAccess();
  if (!allowed) return [];
  const { data } = await supabase.from("invoices").select("id,invoice_number,client_id,client_organization_id,description,status,total_amount,amount,currency,due_date,issued_at,document_id,payment_mode").order("created_at", { ascending: false });
  return data ?? [];
}

export async function getAdminInvoice(id: string) {
  const { supabase, allowed } = await requireFinanceAccess();
  if (!allowed) return null;
  const { data: invoice } = await supabase.from("invoices").select("*").eq("id", id).maybeSingle();
  if (!invoice) return null;

  const [itemsResult, paymentsResult, receiptsResult, projectResult] = await Promise.all([
    supabase.from("invoice_items").select("*").eq("invoice_id", id).order("created_at", { ascending: true }),
    supabase.from("payments").select("*").eq("invoice_id", id).order("created_at", { ascending: false }),
    supabase.from("payment_receipts").select("*").eq("invoice_id", id).order("issued_at", { ascending: false }),
    invoice.project_id ? supabase.from("projects").select("id,title,service_type,service_id").eq("id", invoice.project_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);

  return {
    invoice,
    items: itemsResult.data ?? [],
    payments: paymentsResult.data ?? [],
    receipts: receiptsResult.data ?? [],
    project: projectResult.data,
  };
}
