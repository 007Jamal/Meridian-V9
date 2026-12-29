import { requireAdminAccessMany } from "@/lib/admin-core";

export async function getProposalAccess() {
  const access = await requireAdminAccessMany(["crm.view", "crm.manage"]);
  return { supabase: access.supabase, user: access.user, canRead: access.allowed.get("crm.view") === true || access.allowed.get("crm.manage") === true, canManage: access.allowed.get("crm.manage") === true };
}

export function proposalPage(value: string | string[] | undefined) {
  const number = typeof value === "string" ? Number(value) : 1;
  return Number.isSafeInteger(number) && number > 0 ? Math.min(number, 10000) : 1;
}
