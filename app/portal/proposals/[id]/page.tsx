import CommercialReviewPage from "@/components/portal/CommercialReviewPage";

export default async function ProposalPage({ params }: { params: Promise<{ id: string }> }) {
  return <CommercialReviewPage kind="proposal" id={(await params).id} />;
}
