import { createClient } from "@/lib/supabase/server";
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

function completedStatus(status: string) {
  return ["completed", "done"].includes(status.toLowerCase());
}

type ProjectRow = {
  id: string;
  title: string;
  service_type: string | null;
  status: string;
  client_facing_status: string | null;
  client_status_message: string | null;
  next_action: string | null;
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
  milestone_id: string;
  client_facing_title: string | null;
  title: string;
  description: string | null;
  status: string;
  due_date: string | null;
  order_index: number;
  visibility: string | null;
};

function formatDate(value: string | null) {
  if (!value) return null;
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}

export async function getPortalProject(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: rawProject } = await supabase
    .from("projects")
    .select("id, title, service_type, status, client_facing_status, client_status_message, next_action, created_at, total_fee")
    .eq("id", id)
    .maybeSingle();
  const project = rawProject as (ProjectRow & { total_fee: number | null }) | null;

  if (!project) return null;

  const { data: rawMilestones } = await supabase
    .from("milestones")
    .select("id, title, client_facing_title, description, status, due_date, order_index")
    .eq("project_id", id)
    .eq("client_visible", true)
    .order("order_index", { ascending: true });
  const milestones = (rawMilestones ?? []) as MilestoneRow[];

  const milestoneIds = milestones.map((milestone) => milestone.id);
  const { data: rawTasks } = milestoneIds.length
    ? await supabase
        .from("project_tasks")
        .select("id, milestone_id, client_facing_title, title, description, status, due_date, order_index, visibility")
        .in("milestone_id", milestoneIds)
        .eq("project_id", id)
        .order("order_index", { ascending: true })
    : { data: [] as TaskRow[] };
  const tasks = (rawTasks ?? []) as TaskRow[];

  const tasksByMilestone = new Map<string, PortalTask[]>();
  for (const task of tasks) {
    const visibility = String(task.visibility ?? "").toLowerCase();
    if (!["client", "public", "client_visible"].includes(visibility)) continue;
    const list = tasksByMilestone.get(task.milestone_id as string) ?? [];
    list.push({
      id: task.id,
      title: task.client_facing_title || task.title,
      status: task.status,
      dueDate: task.due_date,
      description: task.description,
      orderIndex: task.order_index,
    });
    tasksByMilestone.set(task.milestone_id as string, list);
  }

  const mappedMilestones: PortalMilestone[] = (milestones ?? []).map((milestone) => ({
    id: milestone.id,
    title: milestone.client_facing_title || milestone.title,
    status: milestone.status,
    dueDate: milestone.due_date,
    description: milestone.description,
    orderIndex: milestone.order_index,
    tasks: tasksByMilestone.get(milestone.id) ?? [],
  }));

  const completed = mappedMilestones.filter((milestone) => completedStatus(milestone.status)).length;
  const progress = mappedMilestones.length ? Math.round((completed / mappedMilestones.length) * 100) : 0;

  return {
    ...project,
    status: project.client_facing_status || project.status,
    progress,
    milestones: mappedMilestones,
    dueDate: mappedMilestones.find((milestone) => !completedStatus(milestone.status))?.dueDate ?? null,
    totalFee: project.total_fee,
    createdDate: formatDate(project.created_at.slice(0, 10)),
  };
}
