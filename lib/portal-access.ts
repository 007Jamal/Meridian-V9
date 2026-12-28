import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isActiveProfile } from "@/lib/access-policy";
import { isUuid } from "@/lib/client-commercial-policy";

// React cache is scoped to the render/request. Never persist identity results
// through a shared Next.js data cache.
export const getPortalAccess = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null, allowed: false };
  const { data: profile } = await supabase.from("profiles").select("id,full_name,email,role,employment_status,suspended_at").eq("id", user.id).maybeSingle();
  return { supabase, user, profile, allowed: isActiveProfile(profile) };
});

export const getClientOrganizationIds = cache(async (userId: string) => {
  if (!isUuid(userId)) throw new Error("Invalid client identity.");
  const { supabase, user, allowed } = await getPortalAccess();
  if (!allowed || user?.id !== userId) throw new Error("Account access unavailable.");
  const membership = await supabase.from("client_organization_members").select("organization_id").eq("profile_id", userId);
  if (membership.error) throw new Error("Organization access could not be verified.");
  const ids = [...new Set((membership.data ?? []).map(row => row.organization_id).filter(isUuid))];
  if (!ids.length) return [];
  const organizations = await supabase.from("client_organizations").select("id").in("id", ids).eq("status", "active");
  if (organizations.error) throw new Error("Organization access could not be verified.");
  return (organizations.data ?? []).map(row => row.id).filter(isUuid);
});
