import { requireAdminAccess } from "@/lib/admin-core";

const RESOURCES: Record<string, { table: string; permission: string; writePermission?: string; writable: boolean; deletePermission?: string; deletable?: boolean; genericEndpoint?: boolean }> = {
  inquiries: { table: "inquiries", permission: "crm.view", writePermission: "crm.manage", writable: true, deletable: false },
  projects: { table: "projects", permission: "projects.view", writePermission: "projects.manage", writable: true, deletable: false },
  milestones: { table: "milestones", permission: "projects.view", writePermission: "projects.manage", writable: true, deletable: false },
  tasks: { table: "project_tasks", permission: "tasks.view", writePermission: "tasks.create", writable: true, deletePermission: "tasks.create", deletable: true },
  changeRequests: { table: "change_requests", permission: "projects.view", writePermission: "projects.manage", writable: true, deletable: false },
  proposals: { table: "proposals", permission: "crm.view", writePermission: "crm.manage", writable: false, deletable: false },
  agreements: { table: "agreements", permission: "crm.view", writePermission: "crm.manage", writable: true, deletable: false },
  support: { table: "support_cases", permission: "clients.view", writePermission: "clients.manage", writable: true, deletable: false },
  meetings: { table: "project_meetings", permission: "projects.view", writePermission: "projects.manage", writable: true, deletable: false },
  meetingMinutes: { table: "meeting_minutes", permission: "projects.view", writePermission: "projects.manage", writable: true, deletable: false },
  employees: { table: "employee_records", permission: "hr.view", writePermission: "hr.manage", writable: true },
  contractors: { table: "contractor_engagements", permission: "hr.view", writePermission: "hr.manage", writable: true },
  recruitment: { table: "recruitment_openings", permission: "hr.view", writePermission: "hr.manage", writable: true },
  applicants: { table: "recruitment_applicants", permission: "hr.view", writePermission: "hr.manage", writable: true },
  leave: { table: "leave_records", permission: "hr.view", writePermission: "hr.manage", writable: true },
  resources: { table: "resources", permission: "resources.view", writePermission: "resources.manage", writable: true },
  resourceVersions: { table: "resource_versions", permission: "resources.view", writePermission: "resources.manage", writable: true },
  services: { table: "services", permission: "content.view", writePermission: "content.manage", writable: true },
  portfolio: { table: "portfolio_projects", permission: "content.view", writePermission: "content.manage", writable: true },
  blog: { table: "blog_posts", permission: "content.view", writePermission: "content.manage", writable: true },
  testimonials: { table: "testimonials", permission: "content.view", writePermission: "content.manage", writable: true },
  team: { table: "team_profiles", permission: "content.view", writePermission: "content.manage", writable: true },
  faqs: { table: "faqs", permission: "content.view", writePermission: "content.manage", writable: true },
  announcements: { table: "announcements", permission: "content.view", writePermission: "content.manage", writable: true },
  seo: { table: "seo_metadata", permission: "content.view", writePermission: "content.manage", writable: true },
  redirects: { table: "seo_redirects", permission: "content.view", writePermission: "content.manage", writable: true },
  finance: { table: "payments", permission: "finance.view", writable: false, deletable: false, genericEndpoint: false },
  refunds: { table: "refunds", permission: "finance.view", writePermission: "finance.manage", writable: true, genericEndpoint: false },
  expenses: { table: "expenses", permission: "finance.view", writePermission: "finance.manage", writable: true, genericEndpoint: false },
  adjustments: { table: "financial_adjustments", permission: "finance.view", writePermission: "finance.manage", writable: true, genericEndpoint: false },
  taxRecords: { table: "tax_records", permission: "finance.view", writePermission: "finance.manage", writable: true, genericEndpoint: false },
};

export function getResource(name: string) { return Object.hasOwn(RESOURCES, name) ? RESOURCES[name] : undefined; }

export async function requireResource(name: string, write = false) {
  const config = getResource(name);
  if (!config) return { ...await requireAdminAccess(), config: null, allowed: false };
  const permission = write && config.writable ? (config.writePermission || config.permission.replace(/\.view$/, ".manage")) : config.permission;
  const auth = await requireAdminAccess(permission);
  return { ...auth, config, allowed: auth.allowed };
}
