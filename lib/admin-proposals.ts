import { requireAdminAccess } from "@/lib/admin-core";

export async function getProposalAccess() {
  const [view, manage] = await Promise.all([requireAdminAccess("crm.view"), requireAdminAccess("crm.manage")]);
  return { supabase: view.supabase, user: view.user, canRead: view.allowed || manage.allowed, canManage: manage.allowed };
}

export function proposalPage(value: string | string[] | undefined) {
  const number = typeof value === "string" ? Number(value) : 1;
  return Number.isSafeInteger(number) && number > 0 ? Math.min(number, 10000) : 1;
}
