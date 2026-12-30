import CommercialReviewPage from "@/components/portal/CommercialReviewPage";

export default async function AgreementPage({ params }: { params: Promise<{ id: string }> }) {
  return <CommercialReviewPage kind="agreement" id={(await params).id} />;
}
