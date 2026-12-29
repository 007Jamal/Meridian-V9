export type AdminMeetingDraft = {
  title: string;
  projectId: string | null;
  meetingType: "discovery" | "project_kickoff" | "review" | "planning" | "support" | "consultation" | "handover" | "other";
  provider: "google_meet" | "zoom" | "teams" | "other";
  startsAtLocal: string;
  endsAtLocal: string | null;
  timezone: string;
  meetingUrl: string | null;
  agenda: string | null;
};

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const types = ["discovery", "project_kickoff", "review", "planning", "support", "consultation", "handover", "other"] as const;
const providers = ["google_meet", "zoom", "teams", "other"] as const;

function validLocalDateTime(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return false;
  const parsed = new Date(`${value}:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 16) === value;
}

export function prepareAdminMeetingDraft(input: unknown, projectIds: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input) || !Array.isArray(projectIds) || projectIds.length > 100 || projectIds.some(id => typeof id !== "string" || !uuid.test(id)) || new Set(projectIds).size !== projectIds.length) {
    return { ok: false as const, error: "Current meeting choices are unavailable. Reload the meeting workspace." };
  }
  const value = input as Record<string, unknown>;
  const title = typeof value.title === "string" ? value.title.trim() : "";
  if (!title || title.length > 160) return { ok: false as const, error: "Enter a meeting title of 1–160 characters." };

  let projectId: string | null = null;
  if (value.projectId !== null && value.projectId !== "") {
    if (typeof value.projectId !== "string" || !uuid.test(value.projectId) || !projectIds.includes(value.projectId)) return { ok: false as const, error: "Choose a project from the current meeting choices." };
    projectId = value.projectId;
  }
  if (typeof value.meetingType !== "string" || !types.includes(value.meetingType as AdminMeetingDraft["meetingType"])) return { ok: false as const, error: "Choose a supported meeting type." };
  if (typeof value.provider !== "string" || !providers.includes(value.provider as AdminMeetingDraft["provider"])) return { ok: false as const, error: "Choose a supported meeting provider." };
  if (!validLocalDateTime(value.startsAtLocal)) return { ok: false as const, error: "Choose a valid proposed local start date and time." };
  const endsAtLocal = value.endsAtLocal === "" || value.endsAtLocal === null ? null : value.endsAtLocal;
  if (endsAtLocal !== null && (!validLocalDateTime(endsAtLocal) || endsAtLocal <= value.startsAtLocal)) return { ok: false as const, error: "The proposed local end must be after its start." };

  const timezone = typeof value.timezone === "string" ? value.timezone.trim() : "";
  try { if (!timezone || timezone.length > 80) throw new Error(); new Intl.DateTimeFormat("en", { timeZone: timezone }); }
  catch { return { ok: false as const, error: "Enter a valid IANA time zone." }; }

  const rawUrl = typeof value.meetingUrl === "string" ? value.meetingUrl.trim() : "";
  let meetingUrl: string | null = null;
  if (rawUrl) {
    try {
      const url = new URL(rawUrl);
      if (url.protocol !== "https:" || url.username || url.password || rawUrl.length > 2048) throw new Error();
      meetingUrl = url.toString();
    } catch { return { ok: false as const, error: "Use a valid HTTPS meeting link without embedded credentials." }; }
  }
  const rawAgenda = typeof value.agenda === "string" ? value.agenda : "";
  if (rawAgenda.length > 5000) return { ok: false as const, error: "Keep the proposed agenda under 5,000 characters." };
  const agenda = rawAgenda.trim() || null;
  return { ok: true as const, draft: { title, projectId, meetingType: value.meetingType as AdminMeetingDraft["meetingType"], provider: value.provider as AdminMeetingDraft["provider"], startsAtLocal: value.startsAtLocal, endsAtLocal, timezone, meetingUrl, agenda } satisfies AdminMeetingDraft };
}
