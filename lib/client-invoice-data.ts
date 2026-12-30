import { getPortalAccess } from "@/lib/portal-access";
import { parseInvoiceDetail, parseInvoiceList } from "@/lib/client-invoice-policy";

export async function loadClientInvoices(page = 1) {
  const access = await getPortalAccess();
  if (!access.user || !access.allowed) return { ok: false as const, error: "Sign in to view your invoices." };
  const result = await access.supabase.rpc("meridian_client_invoices", { p_id: null, p_page: page });
  const data = result.error ? null : parseInvoiceList(result.data, page);
  if (!data) return { ok: false as const, error: "Your invoices could not be loaded. Please try again later." };
  return { ok: true as const, ...data };
}

export async function loadClientInvoice(id: string) {
  const access = await getPortalAccess();
  if (!access.user || !access.allowed) return { ok: false as const, status: 401 };
  const result = await access.supabase.rpc("meridian_client_invoices", { p_id: id, p_page: 1 });
  if (result.error) return { ok: false as const, status: 503 };
  const parsed = parseInvoiceDetail(result.data, id);
  if (!parsed.ok) return { ok: false as const, status: 503 };
  if (!parsed.data) return { ok: false as const, status: 404 };
  return { ok: true as const, data: parsed.data };
}
