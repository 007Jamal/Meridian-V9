import Link from "next/link";
import IntentLink from "@/components/IntentLink";
import BrandLogo from "@/components/brand/BrandLogo";

const groups = [
  { label: "Work", links: [["Dashboard", "/admin"], ["Projects", "/admin/projects"], ["Meetings", "/admin/meetings"], ["Communication", "/admin/communications"], ["Support", "/admin/support"], ["AI operations", "/admin/ai"]] },
  { label: "Commercial", links: [["Lifecycle", "/admin/commercial"], ["Enquiries", "/admin/inquiries"], ["Proposals", "/admin/proposals"], ["Agreements", "/admin/agreements"], ["Invoices", "/admin/invoices"], ["Payments", "/admin/payments"], ["Payment reconciliation", "/admin/reconciliation"], ["Refunds", "/admin/refunds"], ["Expenses", "/admin/expenses"], ["Adjustments", "/admin/adjustments"], ["Tax records", "/admin/tax"], ["Activation", "/admin/activations"], ["Projects", "/admin/projects"], ["Delivery templates", "/admin/projects/templates"], ["Finance", "/admin/finance"], ["Referral commissions", "/admin/referrals"], ["Referral program terms", "/admin/referrals/program"]] },
  { label: "People", links: [["People", "/admin/people"], ["HR", "/admin/hr"], ["Prepare invitation", "/admin/invitations/new"], ["Request a permission", "/admin/permissions/request"], ["Permission requests", "/admin/permissions"], ["Permission catalog", "/admin/permissions/catalog"], ["Grant records", "/admin/permissions/grants"]] },
  { label: "Content", links: [["Services", "/admin/services"], ["Portfolio", "/admin/portfolio"], ["Blog", "/admin/blog"], ["FAQs", "/admin/faqs"], ["Team", "/admin/team"], ["Testimonials", "/admin/testimonials"], ["SEO review", "/admin/seo"]] },
  { label: "Knowledge", links: [["Resource Center", "/admin/resources"]] },
  { label: "Governance", links: [["Notifications", "/admin/notifications"], ["Audit log", "/admin/audit-log"], ["Legal documents", "/admin/legal"], ["Incident response", "/admin/incidents"], ["Privacy requests", "/admin/privacy-requests"], ["Backup and recovery", "/admin/recovery"], ["Settings", "/admin/settings"]] },
];

export default function AdminShell({ children, title = "Administration" }: { children: React.ReactNode; title?: string }) {
  const navigation=groups.map(group=><div key={group.label}><p className="mb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-gray">{group.label}</p><nav aria-label={group.label} className="space-y-1">{group.links.map(([label,href])=><IntentLink key={href} href={href} className="block rounded-lg px-3 py-2 text-xs font-medium hover:bg-white">{label}</IntentLink>)}</nav></div>);
  return <div className="min-h-screen bg-pale text-navy">
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <div><BrandLogo href="/admin" ariaLabel="Meridian Admin dashboard" size="compact" /><p className="ml-[42px] text-[11px] text-gray">{title}</p></div>
        <div className="flex gap-2"><Link href="/" className="rounded-lg border border-line px-3 py-2 text-xs font-semibold">Public site</Link><Link href="/portal" className="rounded-lg border border-line px-3 py-2 text-xs font-semibold">Portal</Link></div>
      </div>
    </header>
    <div className="mx-auto grid max-w-7xl gap-7 px-5 py-7 lg:grid-cols-[220px_minmax(0,1fr)] sm:px-8">
      <details className="rounded-xl border border-line bg-white p-4 lg:hidden"><summary className="cursor-pointer text-sm font-semibold">Admin navigation</summary><div className="mt-4 grid gap-5 sm:grid-cols-2">{navigation}</div></details>
      <aside className="hidden space-y-5 lg:block">{navigation}</aside>
      <main className="min-w-0">{children}</main>
    </div>
  </div>;
}
