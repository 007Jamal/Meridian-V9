import { getClientOrganizationIds, getPortalAccess } from "@/lib/portal-access";
import { portalOwnerFilter, portalOwnsRecord } from "@/lib/portal-workspace-policy";
import { accountDetails, accountPreferences, clientBooking, clientDocument, clientSlot, documentOwnerFilter, ownsClientDocument } from "@/lib/portal-account-policy";

export async function loadAccountSettings() {
  const access = await getPortalAccess();
  if (!access.allowed || !access.user) return { ok: false as const, status: 401 };
  try {
    const profile = await access.supabase.from("profiles").select("id,full_name,username,email").eq("id", access.user.id).maybeSingle();
    if (profile.error || !profile.data) throw new Error("Profile unavailable");
    return { ok: true as const, details: accountDetails(profile.data, access.user.id) };
  } catch { return { ok: false as const, status: 503 }; }
}
export async function loadAccountPreferences() {
  const access = await getPortalAccess();
  if (!access.allowed || !access.user) return { ok: false as const, status: 401 };
  try {
    const result = await access.supabase.from("notification_preferences").select("profile_id,in_app_enabled,email_enabled").eq("profile_id", access.user.id).maybeSingle();
    if (result.error) throw new Error("Preferences unavailable");
    return { ok: true as const, preferences: result.data ? accountPreferences(result.data, access.user.id) : null };
  } catch { return { ok: false as const, status: 503 }; }
}
export async function loadAccountBookings(page = 1, id?: string) {
  const access = await getPortalAccess();
  if (!access.allowed || !access.user) return { ok: false as const, status: 401 };
  try {
    let query = access.supabase.from("bookings").select("id,client_id,type,status,availability_id,created_at").eq("client_id", access.user.id).order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * 25, (page - 1) * 25 + 25);
    if (id) query = query.eq("id", id);
    const result = await query;
    if (result.error || (id && (result.data?.length ?? 0) > 1)) throw new Error("Bookings unavailable");
    const bookings = (result.data ?? []).slice(0, 25).map(value => {
      const booking = clientBooking(value, access.user!.id);
      if (id && booking.id !== id) throw new Error("Unexpected booking");
      return booking;
    });
    // Validate the sentinel too; it must never influence pagination from another account.
    (result.data ?? []).slice(25).forEach(value => clientBooking(value, access.user!.id));
    if (id && !bookings.length) return { ok: false as const, status: 404 };
    const slotIds = [...new Set(bookings.map(booking => booking.availabilityId).filter((value): value is string => !!value))];
    const slots = slotIds.length ? await access.supabase.from("availability").select("id,start_time,end_time").in("id", slotIds).limit(26) : { data: [], error: null };
    if (slots.error) throw new Error("Booking times unavailable");
    const times = (slots.data ?? []).map(clientSlot);
    if (times.some(slot => !slotIds.includes(slot.id)) || new Set(times.map(slot => slot.id)).size !== times.length) throw new Error("Unexpected booking time");
    return { ok: true as const, rows: bookings.map(booking => ({ ...booking, slot: times.find(slot => slot.id === booking.availabilityId) ?? null })), hasMore: (result.data?.length ?? 0) > 25 };
  } catch { return { ok: false as const, status: 503 }; }
}
export async function loadAccountDocuments(page = 1, id?: string) {
  const access = await getPortalAccess();
  if (!access.allowed || !access.user) return { ok: false as const, status: 401 };
  try {
    const organizations = await getClientOrganizationIds(access.user.id);
    if (organizations.length > 100) throw new Error("Scope too large");
    const projectScope = { userId: access.user.id, organizations };
    const projects = await access.supabase.from("projects").select("id,client_id,organization_id").or(portalOwnerFilter(projectScope, "client_id")).order("id").limit(101);
    if (projects.error || (projects.data?.length ?? 0) > 100 || projects.data?.some(project => !portalOwnsRecord(project, projectScope, "client_id"))) throw new Error("Project scope unavailable");
    const scope = { ...projectScope, projects: (projects.data ?? []).map(project => project.id) };
    let query = access.supabase.from("documents").select("id,owner_profile_id,client_organization_id,project_id,title,description,document_number,document_type,version_number,issued_at,created_at,expires_at,visibility,status").or(documentOwnerFilter(scope)).eq("visibility", "client").eq("status", "active").order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * 25, (page - 1) * 25 + 25);
    if (id) query = query.eq("id", id);
    const result = await query;
    if (result.error || (id && (result.data?.length ?? 0) > 1) || result.data?.some(record => !ownsClientDocument(record, scope) || (id && record.id !== id))) throw new Error("Documents unavailable");
    const rows = (result.data ?? []).map(clientDocument);
    if (id && !rows.length) return { ok: false as const, status: 404 };
    return { ok: true as const, rows: rows.slice(0, 25), hasMore: rows.length > 25 };
  } catch { return { ok: false as const, status: 503 }; }
}
