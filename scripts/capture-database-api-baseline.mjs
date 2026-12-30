import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

function foreignKeyMetadata(description) {
  if (typeof description !== "string") return {};
  const match = description.match(/<fk table='([a-zA-Z_][a-zA-Z0-9_]*)' column='([a-zA-Z_][a-zA-Z0-9_]*)'\s*\/>/);
  return match ? { foreign_key: { table: match[1], column: match[2] } } : {};
}

// Retain schema metadata only. OpenAPI may contain descriptions/examples/defaults
// containing business information, so never store the raw response.
export function sanitizeSchema(spec) {
  if (!spec || typeof spec !== "object" || !spec.paths) throw new Error("Invalid OpenAPI schema");
  const definitions = spec.definitions ?? spec.components?.schemas ?? {};
  const tables = Object.fromEntries(Object.entries(definitions).sort().map(([name, definition]) => [name, {
    required: definition.required ?? [],
    columns: Object.fromEntries(Object.entries(definition.properties ?? {}).sort().map(([column, value]) => [column, {
      ...Object.fromEntries(["type", "format", "enum", "$ref"].filter(key => key in value).map(key => [key, value[key]])),
      ...foreignKeyMetadata(value.description),
      ...(value.items ? { items: Object.fromEntries(["type", "format", "$ref"].filter(key => key in value.items).map(key => [key, value.items[key]])) } : {}),
    }])),
  }]));
  return {
    evidence: "PostgREST OpenAPI metadata. Policies, triggers, indexes, foreign keys and function bodies are not established by this export.",
    tables,
    rpc: Object.fromEntries(Object.entries(spec.paths).filter(([name]) => name.startsWith("/rpc/")).sort().map(([name, operations]) => [name.slice(5), {
      methods: Object.keys(operations).filter(method => ["get", "post"].includes(method)),
      arguments: Object.fromEntries((operations.post?.parameters ?? []).filter(param => param.in === "body").flatMap(param => Object.entries(param.schema?.properties ?? {})).map(([key, value]) => [key, Object.fromEntries(["type", "format", "$ref"].filter(field => field in value).map(field => [field, value[field]]))])),
    }])),
  };
}

export function capture() {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) throw new Error("Supabase URL and service-role binding are required");
  const url = new URL("/rest/v1/", base);
  if (url.protocol !== "https:") throw new Error("HTTPS is required");
  // Headers go through stdin, never shell interpolation or process arguments.
  const result = spawnSync("curl", ["--silent", "--show-error", "--fail", "--max-time", "30", "--config", "-"], {
    input: [`url = ${JSON.stringify(url.href)}`, `header = ${JSON.stringify(`apikey: ${key}`)}`, `header = ${JSON.stringify(`Authorization: Bearer ${key}`)}`, 'header = "Accept: application/openapi+json"'].join("\n"),
    encoding: "utf8", maxBuffer: 20 * 1024 * 1024,
  });
  if (result.status !== 0) throw new Error(`Schema request failed (curl exit ${result.status ?? "unavailable"}). No response or credentials were saved.`);
  const schema = sanitizeSchema(JSON.parse(result.stdout));
  const output = process.argv[2] || "supabase/baseline/api-schema.json";
  writeFileSync(output, JSON.stringify(schema, null, 2) + "\n", { mode: 0o600 });
  console.log(`Saved schema metadata for ${Object.keys(schema.tables).length} entities and ${Object.keys(schema.rpc).length} RPCs to ${output}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { capture(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
