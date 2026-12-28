import Link from "next/link";
import { loadAccountBookings } from "@/lib/portal-account-data";
import { portalPage } from "@/lib/portal-workspace-policy";
import { portalDate } from "@/lib/portal-workspace-data";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
import PortalPagination from "@/components/portal/PortalPagination";
export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = portalPage((await searchParams).page), result = await loadAccountBookings(page);
  return <div className="space-y-7">
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Meet with Meridian</p><h1 className="mt-1 font-serif text-4xl text-navy">Bookings</h1><p className="mt-2 max-w-xl text-sm leading-6 text-gray">Consultation and meeting requests connected to your account. A guest request is linked separately after ownership is verified.</p><Link href="/portal/bookings/new" className="mt-5 inline-flex rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Prepare a call request</Link></header>
    {!result.ok ? <PortalWorkspaceState error title="Bookings unavailable" description="We could not load your bookings and scheduled times. Please try again." href={`/portal/bookings?page=${page}`} label="Try again"/> : <>
      {result.rows.length ? <section aria-label="Your bookings" className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{result.rows.map(booking => <Link key={booking.id} href={`/portal/bookings/${booking.id}`} className="flex flex-col gap-4 p-5 hover:bg-pale sm:flex-row sm:items-start sm:justify-between sm:p-6"><div><h2 className="text-sm font-semibold text-navy">{booking.title}</h2><p className="mt-2 text-xs text-gray">Requested {portalDate(booking.createdAt)}</p><p className="mt-3 text-sm text-gray">{booking.slot ? `Scheduled ${portalDate(booking.slot.start)} (UTC)` : booking.availabilityId ? "Scheduled time unavailable" : "No time is attached yet"}</p></div><span className="w-fit shrink-0 rounded-full bg-pale px-3 py-1.5 text-xs font-semibold text-navy">{booking.status}</span></Link>)}</section> : <PortalWorkspaceState title="No bookings on this page" description="Account-linked consultations and meeting requests will appear here. A preferred time is not a confirmed reservation."/>}
      <PortalPagination page={page} hasMore={result.hasMore} base="/portal/bookings" label="Booking pages"/>
    </>}
    <nav aria-label="Booking workspaces" className="flex flex-wrap gap-4 text-sm font-semibold text-accent"><Link href="/portal/meetings">Scheduled meetings</Link><Link href="/portal/enquiries">Your enquiries</Link><Link href="/portal/support/new">Prepare a support request</Link></nav>
  </div>;
}
