import Link from "next/link";
import { getPortalBookings } from "@/lib/portal-data";

function formatDate(value: string) { return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); }

export default async function BookingsPage() {
  const bookings = await getPortalBookings();
  return <div className="space-y-7">
    <section><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Meet with Meridian</p><h1 className="mt-1 font-serif text-4xl text-navy">Bookings</h1><p className="mt-2 max-w-xl text-sm leading-6 text-gray">Review consultation and meeting requests connected to your Meridian account.</p></section>
    <section className="overflow-hidden rounded-2xl border border-line bg-white">
      {bookings.length ? <div className="divide-y divide-line">{bookings.map((booking) => <article key={booking.id} className="p-5 sm:p-6"><div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between"><div><p className="text-sm font-semibold capitalize text-navy">{booking.type || "Consultation"}</p><p className="mt-1 text-xs text-gray">Requested {formatDate(booking.created_at)}</p>{booking.slot ? <p className="mt-3 text-sm text-navy"><span className="font-semibold">Scheduled:</span> {formatDate(booking.slot.start_time)}</p> : <p className="mt-3 text-sm text-gray">No time slot is currently attached.</p>}</div><span className="w-fit rounded-full bg-pale px-3 py-1.5 text-[10px] font-semibold capitalize text-accent">{booking.status || "pending"}</span></div>{booking.notes ? <p className="mt-4 rounded-xl bg-[#fafbfd] p-4 text-xs leading-5 text-gray">{booking.notes}</p> : null}</article>)}</div> : <div className="p-8 sm:p-10"><h2 className="font-serif text-2xl text-navy">No bookings yet.</h2><p className="mt-2 max-w-lg text-sm leading-6 text-gray">When you book a Meridian consultation or meeting, its status and time will appear here.</p><Link href="/contact" className="mt-5 inline-flex rounded-xl bg-navy px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1d3961]">Book a consultation</Link></div>}
    </section>
  </div>;
}
