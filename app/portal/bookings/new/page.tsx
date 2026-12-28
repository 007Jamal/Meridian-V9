import ConsultationPreparation from "@/components/portal/ConsultationPreparation";
export default function NewBookingPage() {
  return <div className="space-y-7"><header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Meet with Meridian</p><h1 className="mt-2 font-serif text-4xl text-navy">Prepare a call request</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-gray">Plan a consultation or a conversation about your project.</p></header><ConsultationPreparation/></div>;
}
