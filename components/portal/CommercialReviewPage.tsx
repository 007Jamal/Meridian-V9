import Link from "next/link";
import { notFound } from "next/navigation";
import { getCommercialReview } from "@/lib/client-commercial-data";
import { isUuid, type CommercialKind } from "@/lib/client-commercial-policy";
import CommercialReview from "@/components/portal/CommercialReview";

export default async function CommercialReviewPage({ kind, id }: { kind: CommercialKind; id: string }) {
  if (!isUuid(id)) notFound();
  const result = await getCommercialReview(kind, id);
  if (!result.ok) {
    if (result.status === 404) notFound();
    return <section role="alert" className="rounded-2xl border border-line bg-white p-6"><h1 className="font-serif text-3xl text-navy">Document unavailable</h1><p className="mt-3 text-sm text-gray">{result.error}</p><Link href="/portal/messages" className="mt-5 inline-block text-sm font-semibold text-accent underline">Contact Meridian</Link></section>;
  }
  return <CommercialReview key={result.data.version ?? result.data.document.id} review={result.data} />;
}
