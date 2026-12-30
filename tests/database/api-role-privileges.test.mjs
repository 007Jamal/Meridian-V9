import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const image = "postgres:17-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325";
const env = { ...process.env };
for (const name of ["DOCKER_HOST", "DOCKER_CONTEXT", "DOCKER_TLS", "DOCKER_TLS_VERIFY", "DOCKER_CERT_PATH"]) delete env[name];
const dockerArgs = ["--host=unix:///var/run/docker.sock"];
const repair = readFileSync(new URL("../../supabase/repairs/004_revoke_api_role_structural_privileges.sql", import.meta.url), "utf8");
let container;

function docker(args, input) {
  return spawnSync("docker", [...dockerArgs, ...args], { env, input, encoding: "utf8", maxBuffer: 2 * 1024 * 1024 });
}
function sql(statement, role = "postgres", ok = true) {
  assert.match(container, /^[a-f0-9]{64}$/);
  const result = docker(["exec", "-i", container, "psql", "-U", "postgres", "-d", "meridian_grants_test", "-X", "-q", "-t", "-A", "--set=ON_ERROR_STOP=1"], `${role === "postgres" ? "" : `set role ${role};`}\n${statement}`);
  if (ok) assert.equal(result.status, 0, result.stderr);
  else assert.notEqual(result.status, 0, result.stderr);
  return ok ? result.stdout.trim() : result;
}

before(async () => {
  const started = docker(["run", "--detach", "--rm", "--network=none", "--env=POSTGRES_DB=meridian_grants_test", "--env=POSTGRES_PASSWORD=local-fixture-only", "--label=meridian.test=api-role-grants", image]);
  assert.equal(started.status, 0, started.stderr);
  container = started.stdout.trim();
  assert.match(container, /^[a-f0-9]{64}$/);
  let ready = false;
  for (let i = 0; i < 60; i++) {
    if (docker(["exec", container, "pg_isready", "-h", "127.0.0.1", "-U", "postgres", "-d", "meridian_grants_test"]).status === 0) { ready = true; break; }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  assert.ok(ready, "Grant test database did not start");
  const tables = Array.from({ length: 88 }, (_, i) => `public.grant_fixture_${String(i + 1).padStart(3, "0")}`);
  const setup = [
    "create role anon nologin; create role authenticated nologin; create role service_role nologin;",
    ...tables.map((table, i) => `create table ${table}(id integer primary key);${i < 44 ? ` grant references,trigger,truncate on ${table} to anon;` : ""}${i < 86 ? ` grant references,trigger,truncate on ${table} to authenticated;` : ""} grant references,trigger,truncate on ${table} to service_role;`),
    `grant select on ${tables.slice(0, 6).join(",")} to anon;`,
    `grant select on ${tables.slice(0, 76).join(",")} to authenticated;`,
    `grant insert on ${tables.slice(0, 68).join(",")} to authenticated;`,
    `grant update on ${tables.slice(0, 58).join(",")} to authenticated;`,
    `grant delete on ${tables.slice(0, 21).join(",")} to authenticated;`,
    `grant select on ${tables.slice(0, 10).join(",")} to service_role;`,
    `grant insert,update,delete on ${tables.slice(0, 2).join(",")} to service_role;`,
    "alter table public.grant_fixture_001 enable row level security; create policy fixture_read on public.grant_fixture_001 for select to authenticated using (true);",
  ].join("\n");
  sql(setup);
});

after(() => {
  if (container && /^[a-f0-9]{64}$/.test(container)) assert.equal(docker(["rm", "--force", "--volumes", container]).status, 0);
});

test("removes only structural API-role grants, preserves data grants and RLS, and is repeatable", () => {
  const dml = sql(`select jsonb_build_object(
    'anon', (select jsonb_object_agg(privilege_type, n) from (select privilege_type, count(distinct table_name) n from information_schema.table_privileges where table_schema='public' and grantee='anon' and privilege_type in ('SELECT','INSERT','UPDATE','DELETE') group by privilege_type) x),
    'authenticated', (select jsonb_object_agg(privilege_type, n) from (select privilege_type, count(distinct table_name) n from information_schema.table_privileges where table_schema='public' and grantee='authenticated' and privilege_type in ('SELECT','INSERT','UPDATE','DELETE') group by privilege_type) x),
    'service_role', (select jsonb_object_agg(privilege_type, n) from (select privilege_type, count(distinct table_name) n from information_schema.table_privileges where table_schema='public' and grantee='service_role' and privilege_type in ('SELECT','INSERT','UPDATE','DELETE') group by privilege_type) x));`);
  const rls = sql("select jsonb_build_object('enabled',(select relrowsecurity from pg_class where oid='public.grant_fixture_001'::regclass),'policy',(select pg_get_expr(polqual,polrelid) from pg_policy where polrelid='public.grant_fixture_001'::regclass and polname='fixture_read'));");
  sql(repair);
  const structural = sql(`select count(*) from information_schema.table_privileges where table_schema='public' and grantee in ('anon','authenticated','service_role') and privilege_type in ('REFERENCES','TRIGGER','TRUNCATE');`);
  assert.equal(structural, "0");
  assert.equal(sql(`select jsonb_build_object(
    'anon', (select jsonb_object_agg(privilege_type, n) from (select privilege_type, count(distinct table_name) n from information_schema.table_privileges where table_schema='public' and grantee='anon' and privilege_type in ('SELECT','INSERT','UPDATE','DELETE') group by privilege_type) x),
    'authenticated', (select jsonb_object_agg(privilege_type, n) from (select privilege_type, count(distinct table_name) n from information_schema.table_privileges where table_schema='public' and grantee='authenticated' and privilege_type in ('SELECT','INSERT','UPDATE','DELETE') group by privilege_type) x),
    'service_role', (select jsonb_object_agg(privilege_type, n) from (select privilege_type, count(distinct table_name) n from information_schema.table_privileges where table_schema='public' and grantee='service_role' and privilege_type in ('SELECT','INSERT','UPDATE','DELETE') group by privilege_type) x));`), dml);
  assert.equal(sql("select jsonb_build_object('enabled',(select relrowsecurity from pg_class where oid='public.grant_fixture_001'::regclass),'policy',(select pg_get_expr(polqual,polrelid) from pg_policy where polrelid='public.grant_fixture_001'::regclass and polname='fixture_read')) is not distinct from '" + rls.replaceAll("'", "''") + "'::jsonb;"), "t");
  sql(repair);
  assert.equal(sql("select count(*) from information_schema.table_privileges where table_schema='public' and grantee in ('anon','authenticated','service_role') and privilege_type in ('REFERENCES','TRIGGER','TRUNCATE');"), "0");
});

test("refuses drifted grants and execution by a non-postgres role", () => {
  sql("grant truncate on public.grant_fixture_001 to anon;");
  const drifted = sql(repair, "postgres", false);
  assert.match(drifted.stderr, /differ from the supplied baseline/);
  const unauthorized = sql(repair, "anon", false);
  assert.match(unauthorized.stderr, /Run this repair as the project postgres SQL Editor role/);
});
