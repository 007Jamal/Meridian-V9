import { cache } from "react";
import { getPortalAccess, getClientOrganizationIds } from "@/lib/portal-access";
import { isUuid } from "@/lib/client-commercial-policy";
import { portalOwnerFilter, portalOwnsRecord } from "@/lib/portal-workspace-policy";
import { activeConversationIds, clientConversation, clientConversationTypes, clientMessage, clientNotification, conversationContextFilter } from "@/lib/portal-communication-policy";

const communicationScope = cache(async (includeProjectScope = false) => {
  const access = await getPortalAccess();
  if (!access.allowed || !access.user) throw new Error("Account unavailable");
  const memberQuery = access.supabase.from("conversation_members").select("conversation_id,profile_id,left_at").eq("profile_id", access.user.id).is("left_at", null).order("conversation_id").limit(201);
  const [members, parallelOrganizations] = includeProjectScope
    ? await Promise.all([memberQuery, getClientOrganizationIds(access.user.id)])
    : [await memberQuery, undefined];
  if (members.error || (members.data?.length ?? 0) > 200) throw new Error("Membership unavailable");
  const ids = activeConversationIds(members.data ?? [], access.user.id);
  if (!ids.length && !includeProjectScope) return { access, scope: { userId: access.user.id, members: ids, organizations: [], projects: [] } };
  const organizations = parallelOrganizations ?? await getClientOrganizationIds(access.user.id);
  if (organizations.length > 100) throw new Error("Organization scope too large");
  const owner = { userId: access.user.id, organizations };
  const projects = await access.supabase.from("projects").select("id,client_id,organization_id").or(portalOwnerFilter(owner, "client_id")).order("id").limit(101);
  if (projects.error || (projects.data?.length ?? 0) > 100 || projects.data?.some(project => !portalOwnsRecord(project, owner, "client_id"))) throw new Error("Project scope unavailable");
  return { access, scope: { ...owner, members: ids, projects: (projects.data ?? []).map(project => project.id) } };
});
const conversationColumns = "id,conversation_type,project_id,client_organization_id,title,status,updated_at";
export async function loadClientConversations(page = 1, id?: string, projectId?: string) {
  try {
    const { access, scope } = await communicationScope(Boolean(projectId));
    if (id && !scope.members.includes(id)) return { ok: false as const, status: 404 };
    if (projectId && (!isUuid(projectId) || !scope.projects.includes(projectId))) return { ok: false as const, status: 404 };
    if (!scope.members.length) return { ok: true as const, rows: [], hasMore: false };
    let query = access.supabase.from("conversations").select(conversationColumns).in("id", scope.members).in("conversation_type", clientConversationTypes).or(conversationContextFilter(scope)).order("updated_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * 25, (page - 1) * 25 + 25);
    if (id) query = query.eq("id", id);
    if (projectId) query = query.eq("project_id", projectId);
    const result = await query;
    if (result.error || (id && (result.data?.length ?? 0) > 1)) throw new Error("Conversations unavailable");
    const rows = (result.data ?? []).map(value => {
      const conversation = clientConversation(value, scope);
      if (id && conversation.id !== id) throw new Error("Unexpected conversation");
      return conversation;
    });
    if (id && !rows.length) return { ok: false as const, status: 404 };
    return { ok: true as const, rows: rows.slice(0, 25), hasMore: rows.length > 25 };
  } catch { return { ok: false as const, status: 503 }; }
}
export async function loadClientThread(id: string, page = 1) {
  const conversations = await loadClientConversations(1, id);
  if (!conversations.ok) return conversations;
  try {
    const { access, scope } = await communicationScope();
    const result = await access.supabase.from("messages").select("id,conversation_id,sender_id,body,message_type,created_at,edited_at,deleted_at").eq("conversation_id", id).eq("message_type", "message").order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * 50, (page - 1) * 50 + 50);
    if (result.error) throw new Error("Messages unavailable");
    const messages = (result.data ?? []).map(value => clientMessage(value, id, scope.userId));
    return { ok: true as const, conversation: conversations.rows[0], messages: messages.slice(0, 50).reverse(), hasMore: messages.length > 50 };
  } catch { return { ok: false as const, status: 503 }; }
}
export async function loadClientNotifications(page = 1, view: "all" | "unread" = "all", id?: string) {
  const access = await getPortalAccess();
  if (!access.allowed || !access.user) return { ok: false as const, status: 401 };
  try {
    let query = access.supabase.from("notifications").select("id,recipient_id,title,body,priority,action_url,read_at,dismissed_at,created_at").eq("recipient_id", access.user.id).is("dismissed_at", null).order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * 25, (page - 1) * 25 + 25);
    if (view === "unread") query = query.is("read_at", null);
    if (id) query = query.eq("id", id);
    const result = await query;
    if (result.error || (id && (result.data?.length ?? 0) > 1)) throw new Error("Notifications unavailable");
    const rows = (result.data ?? []).map(value => {
      const notification = clientNotification(value, access.user!.id);
      if ((id && notification.id !== id) || (view === "unread" && notification.read)) throw new Error("Unexpected notification");
      return notification;
    });
    if (id && !rows.length) return { ok: false as const, status: 404 };
    return { ok: true as const, rows: rows.slice(0, 25), hasMore: rows.length > 25 };
  } catch { return { ok: false as const, status: 503 }; }
}
