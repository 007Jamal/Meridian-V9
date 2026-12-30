import CommercialList from "@/components/portal/CommercialList";

export default async function AgreementsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const value = Number((await searchParams).page ?? 1);
  const page = Number.isSafeInteger(value) && value > 0 && value <= Number.MAX_SAFE_INTEGER / 25 ? value : 1;
  return <CommercialList kind="agreement" page={page} />;
}
