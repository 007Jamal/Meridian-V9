export type ProjectTemplateDraft = {
  title: string;
  service: string;
  outcome: string;
  milestones: string[];
  tasks: string[];
  teamRoles: string[];
  acceptanceCriteria: string[];
  handoffChecklist: string[];
  clientVisibility: string;
  versionNote: string;
};

type ListResult = { ok: true; items: string[] } | { ok: false; error: string };

function text(value: unknown, label: string, min: number, max: number) {
  if (typeof value !== "string") return { ok: false as const, error: `${label} must be text.` };
  const normalized = value.trim();
  if (normalized.length < min) return { ok: false as const, error: `${label} must contain at least ${min} characters.` };
  if (normalized.length > max) return { ok: false as const, error: `${label} must contain ${max} characters or fewer.` };
  return { ok: true as const, value: normalized };
}

function lines(value: unknown, label: string, minimum: number, maximum: number, itemMaximum: number): ListResult {
  if (typeof value !== "string") return { ok: false, error: `${label} must be entered as one item per line.` };
  const items = value.split(/\r?\n/).map(item => item.trim()).filter(Boolean);
  if (items.length < minimum) return { ok: false, error: `Add at least ${minimum} ${label.toLowerCase()} item.` };
  if (items.length > maximum) return { ok: false, error: `Use no more than ${maximum} ${label.toLowerCase()} items.` };
  if (items.some(item => item.length < 3 || item.length > itemMaximum)) return { ok: false, error: `${label} items must contain 3–${itemMaximum} characters.` };
  if (new Set(items.map(item => item.toLocaleLowerCase())).size !== items.length) return { ok: false, error: `Remove duplicate ${label.toLowerCase()} items.` };
  return { ok: true, items };
}

export function prepareProjectTemplate(input: Record<string, unknown>) {
  const title = text(input.title, "Template name", 3, 120);
  if (!title.ok) return title;
  const service = text(input.service, "Service or delivery type", 2, 120);
  if (!service.ok) return service;
  const outcome = text(input.outcome, "Client outcome", 10, 800);
  if (!outcome.ok) return outcome;
  const milestones = lines(input.milestones, "Milestones", 1, 12, 120);
  if (!milestones.ok) return milestones;
  const tasks = lines(input.tasks, "Starter tasks", 1, 30, 160);
  if (!tasks.ok) return tasks;
  const teamRoles = lines(input.teamRoles, "Team roles", 1, 10, 100);
  if (!teamRoles.ok) return teamRoles;
  const acceptanceCriteria = lines(input.acceptanceCriteria, "Client acceptance criteria", 1, 12, 200);
  if (!acceptanceCriteria.ok) return acceptanceCriteria;
  const handoffChecklist = lines(input.handoffChecklist, "Handoff checklist", 1, 12, 200);
  if (!handoffChecklist.ok) return handoffChecklist;
  const clientVisibility = text(input.clientVisibility, "Client visibility guidance", 10, 800);
  if (!clientVisibility.ok) return clientVisibility;
  const versionNote = text(input.versionNote, "Version rationale", 5, 240);
  if (!versionNote.ok) return versionNote;
  return {
    ok: true as const,
    draft: { title: title.value, service: service.value, outcome: outcome.value, milestones: milestones.items, tasks: tasks.items, teamRoles: teamRoles.items, acceptanceCriteria: acceptanceCriteria.items, handoffChecklist: handoffChecklist.items, clientVisibility: clientVisibility.value, versionNote: versionNote.value } satisfies ProjectTemplateDraft,
  };
}
