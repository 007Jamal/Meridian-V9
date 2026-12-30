import { getClientOrganizationIds, getPortalAccess } from "@/lib/portal-access";
import { clientProjectChangeRequest, clientProjectUpdate, portalOwnerFilter, portalOwnsRecord } from "@/lib/portal-workspace-policy";
import { projectPreview } from "@/lib/portal-overview-policy";
export { loadClientInvoices as getPortalInvoices, loadClientInvoice as getPortalInvoice } from "@/lib/client-invoice-data";

export type PortalProject = {
  id: string;
  title: string;
  serviceType: string | null;
  status: string;
  clientFacingStatus: string | null;
  statusMessage: string | null;
  nextAction: string | null;
  createdAt: string;
  progress: number | null;
  dueDate: string | null;
  summary: string;
  accent: string;
};

export type PortalMilestone = {
  id: string;
  title: string;
  status: string;
  dueDate: string | null;
  description: string | null;
  orderIndex: number;
  tasks: PortalTask[];
};

export type PortalTask = {
  id: string;
  title: string;
  status: string;
  dueDate: string | null;
  description: string | null;
  orderIndex: number;
};

export type PortalProjectUpdate = { id:string; title:string; body:string; createdAt:string };
export type PortalProjectChangeRequest = { id:string; title:string; description:string; clientMessage:string|null; status:string; createdAt:string };

function completedStatus(status: string) {
  return ["completed", "done"].includes(status.toLowerCase());
}

type ProjectRow = {
  id: string;
  client_id: string | null;
  organization_id: string | null;
  title: string;
  service_type: string | null;
  status: string;
  client_facing_status: string | null;
  client_status_message: string | null;
  created_at: string;
};

type MilestoneRow = {
  id: string;
  project_id: string;
  title: string;
  client_facing_title?: string | null;
  description: string | null;
  status: string;
  due_date: string | null;
  order_index: number;
};

type TaskRow = {
  id: string;
  project_id: string;
  milestone_id: string;
  client_facing_title: string | null;
  title: string;
  description: string | null;
  status: string;
  due_date: string | null;
  order_index: number;
  visibility: string | null;
};

export async function getPortalProject(id: string) {
  const access = await getPortalAccess();
  if (!access.allowed || !access.user) return { ok: false as const, status: 401 };
  try {
    const organizations = await getClientOrganizationIds(access.user.id);
    if (organizations.length > 100) throw new Error("Project scope too large");
    const scope = { userId: access.user.id, organizations };
    const projectResult = await access.supabase.from("projects")
      .select("id,client_id,organization_id,title,service_type,status,client_facing_status,client_status_message,created_at")
      .eq("id", id).or(portalOwnerFilter(scope, "client_id")).limit(2);
    if (projectResult.error || (projectResult.data?.length ?? 0) > 1) throw new Error("Project unavailable");
    const project = projectResult.data?.[0] as ProjectRow | undefined;
    if (!project) return { ok: false as const, status: 404 };
    if (!portalOwnsRecord(project, scope, "client_id")) throw new Error("Project scope mismatch");

    const [milestoneResult, updateResult, changeRequestResult] = await Promise.all([
      access.supabase.from("milestones")
        .select("id,project_id,title,client_facing_title,description,status,due_date,order_index")
        .eq("project_id", id).eq("client_visible", true).order("order_index", { ascending: true }).order("id").range(0, 100),
      access.supabase.from("project_updates")
        .select("id,project_id,title,body,visibility,created_at")
        .eq("project_id", id).in("visibility", ["client", "public", "client_visible"])
        .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(25),
      access.supabase.from("change_requests")
        .select("id,project_id,title,description,client_facing_message,status,created_at")
        .eq("project_id", id).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(25),
    ]);
    let deliveryAvailable = !milestoneResult.error && (milestoneResult.data?.length ?? 0) <= 100;
    const milestones = deliveryAvailable ? (milestoneResult.data ?? []) as MilestoneRow[] : [];
    if (milestones.some(milestone => milestone.project_id !== id)) throw new Error("Milestone scope mismatch");

    const milestoneIds = milestones.map(milestone => milestone.id);
    let tasks: TaskRow[] = [];
    if (deliveryAvailable && milestoneIds.length) {
      const taskResult = await access.supabase.from("project_tasks")
        .select("id,project_id,milestone_id,client_facing_title,title,description,status,due_date,order_index,visibility")
        .eq("project_id", id).in("milestone_id", milestoneIds).in("visibility", ["client", "public", "client_visible"])
        .order("order_index", { ascending: true }).order("id").range(0, 200);
      if (taskResult.error || (taskResult.data?.length ?? 0) > 200) deliveryAvailable = false;
      else tasks = (taskResult.data ?? []) as TaskRow[];
    }
    if (tasks.some(task => task.project_id !== id || !milestoneIds.includes(task.milestone_id) || !["client", "public", "client_visible"].includes(String(task.visibility).toLowerCase()))) throw new Error("Task visibility mismatch");

    let updatesAvailable = !updateResult.error && Array.isArray(updateResult.data) && updateResult.data.length <= 25;
    let updates: PortalProjectUpdate[] = [];
    if (updatesAvailable) {
      try { updates = (updateResult.data ?? []).map(row => clientProjectUpdate(row, id)); }
      catch { updatesAvailable = false; updates = []; }
    }

    let changeRequestsAvailable = !changeRequestResult.error && Array.isArray(changeRequestResult.data) && changeRequestResult.data.length <= 25;
    let changeRequests: PortalProjectChangeRequest[] = [];
    if (changeRequestsAvailable) {
      try { changeRequests = (changeRequestResult.data ?? []).map(row => clientProjectChangeRequest(row, id)); }
      catch { changeRequestsAvailable = false; changeRequests = []; }
    }

    const tasksByMilestone = new Map<string, PortalTask[]>();
    for (const task of tasks) {
      const clientTitle = task.client_facing_title?.trim();
      if (!clientTitle) continue;
      const list = tasksByMilestone.get(task.milestone_id) ?? [];
      list.push({ id: task.id, title: clientTitle, status: task.status, dueDate: task.due_date, description: task.description, orderIndex: task.order_index });
      tasksByMilestone.set(task.milestone_id, list);
    }
    const mappedMilestones: PortalMilestone[] = deliveryAvailable ? milestones.map((milestone, index) => ({
      id: milestone.id,
      title: milestone.client_facing_title?.trim() || `Milestone ${index + 1}`,
      status: milestone.status,
      dueDate: milestone.due_date,
      description: milestone.description,
      orderIndex: milestone.order_index,
      tasks: tasksByMilestone.get(milestone.id) ?? [],
    })) : [];
    const preview = projectPreview(project);
    const completed = mappedMilestones.filter(milestone => completedStatus(milestone.status)).length;
    return { ok: true as const, project: {
      id: project.id,
      title: preview.title,
      serviceType: preview.serviceType,
      status: preview.status,
      clientStatusMessage: preview.statusMessage,
      progress: deliveryAvailable && mappedMilestones.length ? Math.round((completed / mappedMilestones.length) * 100) : null,
      dueDate: deliveryAvailable ? mappedMilestones.find(milestone => !completedStatus(milestone.status))?.dueDate ?? null : null,
      milestones: mappedMilestones,
      deliveryAvailable,
      updates,
      updatesAvailable,
      changeRequests,
      changeRequestsAvailable,
    } };
  } catch {
    return { ok: false as const, status: 503 };
  }
}
