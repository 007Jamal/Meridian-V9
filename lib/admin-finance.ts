import { createClient } from "@/lib/supabase/server";

export async function requireFinanceAccess() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null, allowed: false };

  const { data: profile } = await supabase.from("profiles").select("full_name,email,role").eq("id", user.id).maybeSingle();
  const [{ data: rolePermission }, { data: grant }] = await Promise.all([
    supabase.from("role_permissions").select("permission_key").eq("role_key", profile?.role ?? "").eq("permission_key", "finance.manage").maybeSingle(),
    supabase.from("permission_grants").select("id").eq("user_id", user.id).eq("permission_key", "finance.manage").eq("scope_type", "global").is("revoked_at", null).or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`).maybeSingle(),
  ]);

  return { supabase, user, profile, allowed: Boolean(rolePermission || grant) };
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
