import type { createClient } from "@/lib/supabase/server";
import { getEditStateFilter } from "@/lib/workflow-policy";

export async function updateBusinessRecord(
  supabase: Awaited<ReturnType<typeof createClient>>,
  table: string,
  id: string,
  changes: Record<string, unknown>,
) {
  let query = supabase.from(table).update(changes).eq("id", id);
  const filter = getEditStateFilter(table);
  // Apply the state gate inside the write, not in a separate preflight read.
  // Issued/accepted terms require a revision rather than rewriting history.
  if (filter) {
    query = query.in(filter.column, filter.states);
    if (filter.mustBeUnissued) query = query.is("issued_at", null);
  }
  const { data, error } = await query.select("*").maybeSingle();
  if (error) return { status: 400, body: { error: "Unable to update record." } };
  if (!data) return { status: 409, body: { error: "The record is unavailable or no longer editable. Reload it or create a revision." } };
  return { status: 200, body: { data } };
}
