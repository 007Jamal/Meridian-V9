import Link from "next/link";
import { notFound } from "next/navigation";
import { isUuid } from "@/lib/client-commercial-policy";
import { loadAccountBookings } from "@/lib/portal-account-data";
import { portalDate } from "@/lib/portal-workspace-data";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
function bookingTime(value: string) { return new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: "UTC" }).format(new Date(value)); }
export default async function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; if (!isUuid(id)) notFound();
  const result = await loadAccountBookings(1, id);
  if (!result.ok) { if (result.status === 404) notFound(); return <PortalWorkspaceState error title="Booking unavailable" description="We could not load this booking and its time. Please try again." href={`/portal/bookings/${id}`} label="Try again"/>; }
  const booking = result.rows[0];
  return <div className="space-y-7"><Link href="/portal/bookings" className="text-sm font-semibold text-accent">Back to bookings</Link><header><h1 className="font-serif text-4xl text-navy">{booking.title}</h1><p className="mt-3 text-sm text-gray">Requested {portalDate(booking.createdAt)} · {booking.status}</p></header><section className="max-w-3xl rounded-2xl border border-line bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl text-navy">Booking details</h2>{booking.slot ? <dl className="mt-5 space-y-4 text-sm"><div><dt className="text-gray">Starts</dt><dd className="mt-1 font-semibold text-navy">{bookingTime(booking.slot.start)} UTC</dd></div><div><dt className="text-gray">Ends</dt><dd className="mt-1 font-semibold text-navy">{bookingTime(booking.slot.end)} UTC</dd></div></dl> : <p className="mt-4 text-sm leading-7 text-gray">{booking.availabilityId ? "The time attached to this booking could not be found. Please contact Meridian before making plans." : "No time is attached to this request yet. Meridian will confirm the arrangements separately."}</p>}<p className="mt-6 border-t border-line pt-5 text-sm leading-7 text-gray">Booking details do not confirm a payment, a project activation or a change to your delivery schedule. Join links and approved minutes appear in Meetings when shared.</p><nav aria-label="Booking actions" className="mt-5 flex flex-wrap gap-4 text-sm font-semibold text-accent"><Link href="/portal/meetings">View meetings</Link><Link href="/portal/support/new">Prepare a booking question</Link></nav></section></div>;
}
