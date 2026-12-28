const currencies = ["NGN", "USD", "GBP", "EUR", "CAD", "AUD"] as const;
export const proposalCurrencies: readonly string[] = currencies;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const fields = ["title", "summary", "scope", "deliverables", "exclusions", "total_amount", "currency", "expires_at"];

export function parseProposalDraft(input: unknown, mode: "create" | "update") {
  const fail = (error: string) => ({ ok: false as const, error });
  if (!input || typeof input !== "object" || Array.isArray(input)) return fail("A proposal object is required.");
  const source = input as Record<string, unknown>;
  const allowed = mode === "create" ? [...fields, "owner_kind", "owner_id", "inquiry_id"] : fields;
  if (Object.keys(source).some(key => !allowed.includes(key))) return fail("Unsupported proposal field.");
  const payload: Record<string, unknown> = {};
  for (const [name, max, required] of [["title", 180, true], ["summary", 4000, false], ["scope", 30000, false]] as const) {
    if (typeof source[name] !== "string") return fail(`${name} must be text.`);
    const value = source[name].trim();
    if ((required && value.length < 3) || value.length > max) return fail(`${name} must contain ${required ? "3" : "0"}–${max} characters.`);
    payload[name] = value || null;
  }
  for (const name of ["deliverables", "exclusions"]) {
    const value = source[name];
    if (!Array.isArray(value) || value.length > 100 || value.some(item => typeof item !== "string" || !item.trim() || item.trim().length > 1000)) return fail(`${name} must contain up to 100 text items, each at most 1,000 characters.`);
    payload[name] = value.map(item => (item as string).trim());
  }
  if (typeof source.currency !== "string" || !proposalCurrencies.includes(source.currency)) return fail("Choose a supported currency.");
  payload.currency = source.currency;
  if (source.total_amount === "" || source.total_amount === null) payload.total_amount = null;
  else {
    if (typeof source.total_amount !== "string" || !/^(0|[1-9]\d{0,9})(\.\d{1,2})?$/.test(source.total_amount)) return fail("Enter an amount from 0 to 9,999,999,999.99 with at most two decimal places.");
    const [whole, fraction = ""] = source.total_amount.split(".");
    payload.total_amount = `${whole}.${fraction.padEnd(2, "0")}`;
  }
  if (source.expires_at === null || source.expires_at === "") payload.expires_at = null;
  else {
    if (typeof source.expires_at !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(source.expires_at) || !Number.isFinite(Date.parse(source.expires_at)) || new Date(source.expires_at).toISOString().slice(0, 19) !== source.expires_at.slice(0, 19)) return fail("Enter a valid expiry time.");
    payload.expires_at = new Date(source.expires_at).toISOString();
  }
  if (mode === "create") {
    if (!["client", "organization"].includes(String(source.owner_kind)) || typeof source.owner_id !== "string" || !uuid.test(source.owner_id)) return fail("Choose a client or organization.");
    payload.client_id = source.owner_kind === "client" ? source.owner_id : null;
    payload.organization_id = source.owner_kind === "organization" ? source.owner_id : null;
    if (source.inquiry_id !== undefined && source.inquiry_id !== null) {
      if (typeof source.inquiry_id !== "string" || !uuid.test(source.inquiry_id)) return fail("Choose a valid source enquiry.");
      payload.inquiry_id = source.inquiry_id;
    }
  }
  return { ok: true as const, payload };
}

export function validDraftVersion(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value));
}
