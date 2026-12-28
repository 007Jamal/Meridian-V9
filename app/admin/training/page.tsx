import { loadInternalResources, operationsAccess } from "@/lib/admin-operations-data";
import { operationsPage } from "@/lib/admin-operations-policy";
import OperationsList from "@/components/admin/OperationsList";

export default async function TrainingPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page);
  const access = await operationsAccess("resources.view");
  const result = access.allowed ? await loadInternalResources(page, undefined, "training") : null;

  return <OperationsList
    title="Training and acknowledgements"
    description="Review training resources visible to your account, including their published version and acknowledgement requirement. This register does not assign training or verify completion."
    base="/admin/training"
    recordBase="/admin/resources"
    page={page}
    denied={!access.allowed}
    error={access.allowed && !result?.ok}
    hasMore={Boolean(result?.ok && result.hasMore)}
    rows={result?.ok ? result.rows.map(record => ({
      id: record.id,
      title: record.title,
      summary: record.summary,
      meta: `${record.status || "Status not recorded"} · ${record.audience || "Audience not recorded"} · Version ${record.version} · ${record.requiresAcknowledgement ? "Acknowledgement required" : "Acknowledgement not required"}`,
    })) : []}
  />;
}
