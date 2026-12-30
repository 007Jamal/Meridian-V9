import { adminUnverifiedOperation } from "@/lib/admin-unverified-operation";

export const runtime = "nodejs";

export async function POST() {
  return adminUnverifiedOperation("bookings.manage", "Meeting invitations are unavailable until attendee scope, consent, scheduling and delivery evidence are verified.");
}
