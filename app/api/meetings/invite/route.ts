import { NextResponse } from "next/server";
import { requireAdminAccess } from "@/lib/admin-core";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { supabase, user, allowed } = await requireAdminAccess("bookings.manage");
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!allowed) return NextResponse.json({ error: "Meeting management permission required." }, { status: 403 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body?.meetingId) return NextResponse.json({ error: "Missing meetingId." }, { status: 400 });
  const { data: meeting } = await supabase.from("project_meetings").select("id,title,starts_at,meeting_url,created_by").eq("id", String(body.meetingId)).maybeSingle();
  if (!meeting) return NextResponse.json({ error: "Meeting not found or inaccessible." }, { status: 404 });
  const attendees = Array.isArray(body.attendees) ? body.attendees : [];
  if (!attendees.length || attendees.length > 50) return NextResponse.json({ error: "Provide 1 to 50 attendees." }, { status: 400 });
  const rows = attendees.map((item) => {
    const attendee = item as Record<string, unknown>;
    return { meeting_id: meeting.id, email: String(attendee.email || "").trim().toLowerCase(), display_name: String(attendee.display_name || attendee.name || "").trim(), attendee_type: "external" };
  }).filter((row) => row.email && row.display_name);
  if (!rows.length) return NextResponse.json({ error: "No valid attendees." }, { status: 400 });
  const { data, error } = await supabase.from("meeting_attendees").insert(rows).select("id,email,display_name,attendee_type,response_status");
  if (error) return NextResponse.json({ error: "Unable to add attendees." }, { status: 400 });

  const resendKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL || "Meridian Solutions <notifications@meridiansolutions.agency>";
  let delivery = "not_configured";
  if (resendKey) {
    const results = await Promise.all((data ?? []).map(async (attendee) => {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json", "Idempotency-Key": `meeting-invite/${meeting.id}/${attendee.id}` },
        body: JSON.stringify({
          from,
          to: [attendee.email],
          subject: `Invitation: ${meeting.title}`,
          html: `<div style="font-family:Arial,sans-serif;line-height:1.6"><p>Hello ${String(attendee.display_name).replace(/[<>&]/g, "")},</p><p>You have been invited to a Meridian Solutions meeting.</p><p><strong>${String(meeting.title).replace(/[<>&]/g, "")}</strong><br>${new Date(String(meeting.starts_at)).toUTCString()}</p>${meeting.meeting_url ? `<p><a href="${String(meeting.meeting_url).replace(/"/g, "&quot;")}">Join meeting</a></p>` : ""}</div>`
        })
      });
      return response.ok;
    }));
    delivery = results.every(Boolean) ? "sent" : "partial_failure";
  }
  return NextResponse.json({ data, invitation_delivery: delivery }, { status: 201 });
}
