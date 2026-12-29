import Link from "next/link";
import { notFound } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import WorkspaceState from "@/components/admin/WorkspaceState";
import RefundDecisionPreparation from "@/components/admin/RefundDecisionPreparation";
import { adminRefundRecord } from "@/lib/admin-refund-policy";
import { requireAdminAccessMany } from "@/lib/admin-core";
import { financeAmountLabel, financeDateLabel } from "@/lib/admin-finance-overview-policy";
import { isUuid } from "@/lib/client-commercial-policy";

export default async function AdminRefundDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const access = await requireAdminAccessMany(["finance.view", "finance.manage"]);
  const canView = access.allowed.get("finance.view") === true;
  const canManage = access.allowed.get("finance.manage") === true;
  if (!canView) return <AdminShell title="Refund request"><OperationsNav/><WorkspaceState title="Permission required" description="Finance view permission is required to review refund requests."/></AdminShell>;

  const result = await access.supabase.from("refunds").select("id,payment_id,amount,currency,status,reason,created_at,approved_at,processed_at").eq("id", id).limit(2);
  if (result.error || (result.data?.length ?? 0) > 1) return <AdminShell title="Refund request"><OperationsNav/><WorkspaceState error title="Refund request unavailable" description="We could not verify this refund request. Try again later." href={`/admin/refunds/${id}`}/></AdminShell>;
  if (!result.data?.length) notFound();
  let record: ReturnType<typeof adminRefundRecord>;
  try { record = adminRefundRecord(result.data[0]); } catch { return <AdminShell title="Refund request"><OperationsNav/><WorkspaceState error title="Refund request unavailable" description="The returned record did not pass validation." href={`/admin/refunds/${id}`}/></AdminShell>; }
  if (record.id !== id) notFound();

  return <AdminShell title="Refund request"><OperationsNav/><div className="space-y-6">
    <Link href="/admin/refunds" className="text-sm font-semibold text-accent">Back to refund requests</Link>
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Finance review</p><h1 className="mt-2 font-serif text-4xl text-navy">Refund request</h1><p className="mt-3 break-all text-sm text-gray">Record {record.id}</p></header>
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl text-navy">Request details</h2><dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2"><div><dt className="text-gray">Payment record</dt><dd className="mt-1 break-all font-semibold text-navy">{record.paymentId}</dd></div><div><dt className="text-gray">Recorded status</dt><dd className="mt-1 font-semibold text-navy">{record.status}</dd></div><div><dt className="text-gray">Requested amount</dt><dd className="mt-1 font-semibold text-navy">{financeAmountLabel(record.amount, record.currency)}</dd></div><div><dt className="text-gray">Request recorded</dt><dd className="mt-1 font-semibold text-navy">{financeDateLabel(record.createdAt)}</dd></div><div><dt className="text-gray">Approval date recorded</dt><dd className="mt-1 font-semibold text-navy">{financeDateLabel(record.approvedAt)}</dd></div><div><dt className="text-gray">Processing date recorded</dt><dd className="mt-1 font-semibold text-navy">{financeDateLabel(record.processedAt)}</dd></div><div className="sm:col-span-2"><dt className="text-gray">Request reason</dt><dd className="mt-1 whitespace-pre-wrap break-words leading-7 text-navy">{record.reason}</dd></div></dl></section>
    <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5"><h2 className="font-semibold text-navy">Recorded information is not processing evidence</h2><p className="mt-2 text-sm leading-7 text-gray">The request does not establish a remaining refundable balance or provider outcome. A recorded approval/processed date does not prove funds were returned. Provider references, requester/reviewer identities and payment metadata are omitted.</p></section>
    <RefundDecisionPreparation canManage={canManage} status={record.status} context={{ recordId: record.id, paymentId: record.paymentId, amountLabel: financeAmountLabel(record.amount, record.currency), requestedAt: financeDateLabel(record.createdAt) }}/>
  </div></AdminShell>;
}
