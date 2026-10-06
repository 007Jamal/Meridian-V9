import { createClient } from "@/lib/supabase/server";

export type PortalProject = {
  id: string;
  title: string;
  serviceType: string | null;
  status: string;
  clientFacingStatus: string | null;
  statusMessage: string | null;
  nextAction: string | null;
  createdAt: string;
  progress: number;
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

function accentFor(index: number) {
  const accents = [
    "from-[#9bb9e7] via-[#557fc7] to-[#142b4f]",
    "from-[#dce9f8] via-[#9db7dd] to-[#526e9d]",
    "from-[#b9d4f2] via-[#6b8fca] to-[#233f6c]",
  ];
  return accents[index % accents.length];
}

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

export async function getPortalIdentity() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email")
    .eq("id", user.id)
    .maybeSingle();

  const unreadResult = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", user.id)
    .is("read_at", null)
    .is("dismissed_at", null);

  return {
    user,
    name: profile?.full_name?.trim() || user.user_metadata?.full_name || user.email?.split("@")[0] || "Client",
    email: profile?.email || user.email || "",
    unreadNotifications: unreadResult.count ?? 0,
  };
}

export async function getPortalProjects(): Promise<PortalProject[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: rawProjects } = await supabase
    .from("projects")
    .select("id, title, service_type, status, client_facing_status, client_status_message, next_action, created_at")
    .order("created_at", { ascending: false });
  const projects = (rawProjects ?? []) as ProjectRow[];

  if (!projects?.length) return [];

  const ids = projects.map((project) => project.id);
  const { data: rawMilestones } = await supabase
    .from("milestones")
    .select("id, project_id, status, due_date, order_index")
    .in("project_id", ids)
    .eq("client_visible", true)
    .order("order_index", { ascending: true });
  const milestones = (rawMilestones ?? []) as Array<Pick<MilestoneRow, "id" | "project_id" | "status" | "due_date" | "order_index">>;

  const milestoneByProject = new Map<string, typeof milestones>();
  for (const milestone of milestones ?? []) {
    const list = milestoneByProject.get(milestone.project_id) ?? [];
    list.push(milestone);
    milestoneByProject.set(milestone.project_id, list);
  }

  return projects.map((project, index) => {
    const projectMilestones = milestoneByProject.get(project.id) ?? [];
    const completed = projectMilestones.filter((milestone) => completedStatus(milestone.status)).length;
    const progress = projectMilestones.length ? Math.round((completed / projectMilestones.length) * 100) : 0;
    const dueDate = projectMilestones.find((milestone) => !completedStatus(milestone.status))?.due_date ?? projectMilestones.at(-1)?.due_date ?? null;
    return {
      id: project.id,
      title: project.title,
      serviceType: project.service_type,
      status: project.client_facing_status || project.status,
      clientFacingStatus: project.client_facing_status,
      statusMessage: project.client_status_message,
      nextAction: project.next_action,
      createdAt: project.created_at,
      progress,
      dueDate,
      summary: project.client_status_message || project.next_action || "Your Meridian project is being managed from this workspace.",
      accent: accentFor(index),
    };
  });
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
        .order("order_index", { ascending: true })
    : { data: [] as TaskRow[] };
  const tasks = (rawTasks ?? []) as TaskRow[];

  const tasksByMilestone = new Map<string, PortalTask[]>();
  for (const task of tasks) {
    const visibility = String(task.visibility ?? "").toLowerCase();
    if (visibility && !["client", "public", "client_visible"].includes(visibility)) continue;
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

export async function getPortalDocuments() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("documents")
    .select("id, media_file_id, document_number, document_type, title, description, project_id, visibility, status, version_number, issued_at, created_at")
    .eq("visibility", "client")
    .eq("status", "active")
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getPortalInvoices() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("invoices")
    .select("id, invoice_number, description, amount, total_amount, currency, status, due_date, issued_at, paid_at, project_id, created_at")
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getPortalInvoice(invoiceId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: invoice } = await supabase
    .from("invoices")
    .select("id, invoice_number, description, amount, subtotal, discount_amount, tax_amount, total_amount, currency, status, due_date, issued_at, paid_at, notes, payment_mode, billing_name, billing_email, billing_address, project_id, document_id")
    .eq("id", invoiceId)
    .maybeSingle();

  if (!invoice) return null;

  const [{ data: items }, { data: payments }, { data: receipts }, { data: project }, { data: milestones }] = await Promise.all([
    supabase.from("invoice_items").select("id, description, quantity, unit_price, tax_amount, line_total, milestone_id").eq("invoice_id", invoiceId).order("created_at", { ascending: true }),
    supabase.from("payments").select("id, amount, currency, status, payment_method, paid_at, provider_reference, milestone_id, created_at").eq("invoice_id", invoiceId).order("created_at", { ascending: false }),
    supabase.from("payment_receipts").select("id, payment_id, receipt_number, amount, currency, status, issued_at, document_id").eq("invoice_id", invoiceId).order("issued_at", { ascending: false }),
    invoice.project_id ? supabase.from("projects").select("id, title").eq("id", invoice.project_id).maybeSingle() : Promise.resolve({ data: null }),
    invoice.payment_mode === "milestone" && invoice.project_id ? supabase.from("milestones").select("id, title, client_facing_title, payment_amount, payment_percentage, payment_due_date, payment_status, payment_required").eq("project_id", invoice.project_id).eq("payment_required", true).eq("client_visible", true).order("order_index", { ascending: true }) : Promise.resolve({ data: [] }),
  ]);

  return { invoice, items: items ?? [], payments: payments ?? [], receipts: receipts ?? [], project, milestones: milestones ?? [] };
}

export async function getPortalNotifications() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("notifications")
    .select("id, notification_type, title, body, priority, action_url, related_entity_type, related_entity_id, read_at, dismissed_at, created_at")
    .eq("recipient_id", user.id)
    .is("dismissed_at", null)
    .order("created_at", { ascending: false })
    .limit(50);
  return data ?? [];
}

export async function getPortalConversations() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: conversations } = await supabase
    .from("conversations")
    .select("id, conversation_type, project_id, title, status, priority, created_at, updated_at")
    .order("updated_at", { ascending: false });

  type ConversationRow = { id: string; conversation_type: string; project_id: string | null; title: string | null; status: string | null; priority: string | null; created_at: string; updated_at: string };
  const rows = (conversations ?? []) as ConversationRow[];
  if (!rows.length) return [];

  const projectIds = [...new Set(rows.map((row) => row.project_id).filter(Boolean))] as string[];
  const { data: projects } = projectIds.length
    ? await supabase.from("projects").select("id, title").in("id", projectIds)
    : { data: [] as { id: string; title: string }[] };
  const projectNames = new Map((projects ?? []).map((project: { id: string; title: string }) => [project.id, project.title]));

  const conversationIds = rows.map((row) => row.id);
  const { data: messages } = await supabase
    .from("messages")
    .select("id, conversation_id, sender_id, body, created_at, deleted_at")
    .in("conversation_id", conversationIds)
    .order("created_at", { ascending: false });

  type MessageRow = {
    id: string;
    conversation_id: string;
    sender_id: string;
    body: string;
    created_at: string;
    deleted_at: string | null;
  };
  const messageRows = (messages ?? []) as MessageRow[];
  const latestByConversation = new Map<string, MessageRow>();
  for (const message of messageRows) {
    if (!latestByConversation.has(message.conversation_id)) latestByConversation.set(message.conversation_id, message);
  }

  return rows.map((conversation) => ({
    ...conversation,
    projectTitle: conversation.project_id ? projectNames.get(conversation.project_id) ?? null : null,
    latestMessage: latestByConversation.get(conversation.id)?.deleted_at ? "Message removed" : latestByConversation.get(conversation.id)?.body ?? "No messages yet.",
    latestMessageAt: latestByConversation.get(conversation.id)?.created_at ?? conversation.updated_at,
  }));
}

export async function getPortalConversation(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: conversation } = await supabase
    .from("conversations")
    .select("id, conversation_type, project_id, title, status, priority, created_at, updated_at")
    .eq("id", id)
    .maybeSingle();
  if (!conversation) return null;

  const { data: project } = conversation.project_id
    ? await supabase.from("projects").select("id, title").eq("id", conversation.project_id).maybeSingle()
    : { data: null };

  const { data: messages } = await supabase
    .from("messages")
    .select("id, sender_id, body, message_type, created_at, edited_at, deleted_at")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true });

  return { ...conversation, projectTitle: project?.title ?? null, messages: messages ?? [], userId: user.id };
}


export async function getPortalMeetings(projectId?: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  let query = supabase
    .from("project_meetings")
    .select("id, project_id, title, meeting_type, status, starts_at, ends_at, timezone, meeting_url, provider, agenda, client_notes, created_at")
    .order("starts_at", { ascending: true });
  if (projectId) query = query.eq("project_id", projectId);

  const { data: meetings } = await query;
  const rows = meetings ?? [];
  if (!rows.length) return [];

  const projectIds = [...new Set(rows.map((meeting: { project_id: string | null }) => meeting.project_id).filter(Boolean))] as string[];
  const { data: projects } = projectIds.length
    ? await supabase.from("projects").select("id, title").in("id", projectIds)
    : { data: [] as { id: string; title: string }[] };
  const projectNames = new Map((projects ?? []).map((project: { id: string; title: string }) => [project.id, project.title]));

  const meetingIds = rows.map((meeting: { id: string }) => meeting.id);
  type MeetingMinutesRow = {
    id: string;
    meeting_id: string;
    summary: string | null;
    discussion_points: string | null;
    decisions: string | null;
    action_items: string | null;
    next_steps: string | null;
    client_visible: boolean;
    status: string;
    published_at: string | null;
  };
  const { data: rawMinutes } = await supabase
    .from("meeting_minutes")
    .select("id, meeting_id, summary, discussion_points, decisions, action_items, next_steps, client_visible, status, published_at")
    .in("meeting_id", meetingIds)
    .eq("client_visible", true)
    .in("status", ["approved", "published"]);
  const minutes = (rawMinutes ?? []) as MeetingMinutesRow[];
  const minutesMap = new Map(minutes.map((minute) => [minute.meeting_id, minute]));

  return rows.map((meeting: (typeof rows)[number]) => ({
    ...meeting,
    projectTitle: meeting.project_id ? projectNames.get(meeting.project_id) ?? null : null,
    minutes: minutesMap.get(meeting.id) ?? null,
  }));
}

export async function getPortalBookings() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("bookings")
    .select("id, type, name, email, notes, amount, status, created_at, updated_at, availability_id")
    .order("created_at", { ascending: false });
  const bookings = data ?? [];
  const availabilityIds = bookings.map((booking: { availability_id: string | null }) => booking.availability_id).filter(Boolean) as string[];
  const { data: slots } = availabilityIds.length
    ? await supabase.from("availability").select("id, start_time, end_time, call_type, is_booked").in("id", availabilityIds)
    : { data: [] as { id: string; start_time: string; end_time: string; call_type: string; is_booked: boolean }[] };
  const slotMap = new Map((slots ?? []).map((slot: { id: string; start_time: string; end_time: string; call_type: string; is_booked: boolean }) => [slot.id, slot]));

  return bookings.map((booking: (typeof bookings)[number]) => ({ ...booking, slot: booking.availability_id ? slotMap.get(booking.availability_id) ?? null : null }));
}
