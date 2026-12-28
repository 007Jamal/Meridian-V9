import { getProposalAccess } from "@/lib/admin-proposals";

// Both enquiry views and proposal drafting share CRM permissions; RLS remains
// in force on every query through the request-bound Supabase client.
export const getInquiryAccess = getProposalAccess;
export const inquiryDetailColumns = "id,name,email,business_name,service_interest,message,budget_range,timeline,project_urgency,preferred_contact_method,company_size,tech_stack,status,client_facing_message,internal_explanation,next_action,reason_code,created_at,updated_at,reviewed_at,submitted_by_profile_id,organization_id,converted_to_project_id,privacy_accepted_at,terms_accepted_at";

export function inquiryDate(value: string | null | undefined) {
  if (!value || !Number.isFinite(Date.parse(value))) return "Not recorded";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(value)) + " UTC";
}
