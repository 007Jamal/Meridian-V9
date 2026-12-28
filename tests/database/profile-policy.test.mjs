import { before, beforeEach, after, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const image = "postgres:17-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325";
const env = { ...process.env };
for (const name of ["DOCKER_HOST", "DOCKER_CONTEXT", "DOCKER_TLS", "DOCKER_TLS_VERIFY", "DOCKER_CERT_PATH"]) delete env[name];
const args = ["--host=unix:///var/run/docker.sock"];
const id = number => `00000000-0000-4000-8000-${String(number).padStart(12, "0")}`;
const literal = value => `'${String(value).replaceAll("'", "''")}'`;
const inventory = JSON.parse(readFileSync(new URL("../../supabase/baseline/profile-policy-inventory.json", import.meta.url), "utf8"));
const repair = readFileSync(new URL("../../supabase/repairs/001_profiles_self_update.sql", import.meta.url), "utf8");
const contactGrant = readFileSync(new URL("../../supabase/repairs/002_profile_contact_update_grant.sql", import.meta.url), "utf8");
let container, originalFailure, beforeRepair, afterRepair;
function docker(command, input) {
  return spawnSync("docker", [...args, ...command], { env, input, encoding: "utf8", maxBuffer: 3 * 1024 * 1024 });
}
function raw(statement, actor, role = "authenticated") {
  assert.match(container, /^[a-f0-9]{64}$/);
  const context = actor ? `set role ${role}; set request.jwt.claim.sub = ${literal(id(actor))};` : "";
  return docker(["exec", "-i", container, "psql", "-U", "postgres", "-d", "meridian_profile_test", "-X", "-q", "-t", "-A", "--set=ON_ERROR_STOP=1", "--set=VERBOSITY=verbose"], `set client_min_messages=warning; ${context}\n${statement}`);
}
function sql(statement, actor, role) { const result = raw(statement, actor, role); assert.equal(result.status, 0, result.stderr); return result.stdout.trim(); }
function json(statement, actor, role) { return JSON.parse(sql(statement, actor, role)); }
function reject(statement, actor, code = "42501", role) {
  const result = raw(statement, actor, role);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, new RegExp(code));
}
function snapshot() {
  return json(`select jsonb_build_object(
    'rows', (select jsonb_agg(to_jsonb(p) order by id) from public.profiles p),
    'acl', (select relacl::text from pg_class where oid='public.profiles'::regclass),
    'rls', (select relrowsecurity from pg_class where oid='public.profiles'::regclass),
    'select_policy', (select pg_get_expr(polqual,polrelid) from pg_policy where polrelid='public.profiles'::regclass and polname='profiles_self_or_authorized'),
    'founder_helper', pg_get_functiondef('public.is_founder()'::regprocedure),
    'permission_helper', pg_get_functiondef('public.has_permission(text)'::regprocedure));`);
}
function seed() {
  sql(`drop trigger if exists zzzz_fixture_profile_change on public.profiles;
    drop function if exists public.fixture_profile_change();
    truncate public.profiles;
    insert into public.profiles(id,username,email,full_name,role,employment_status,suspended_at)
    values ${[
      [1, "client", "active", "null"], [2, "client", "active", "null"],
      [3, "staff", "active", "null"], [4, "founder", "active", "null"],
      [5, "super_admin", "active", "null"], [6, "client", "inactive", "null"],
      [7, "client", "active", "now()"], [8, "admin", "active", "null"],
      [9, "contractor", "active", "null"], [10, "lead", "active", "null"],
      [11, "unknown", "active", "null"], [12, "founder", "inactive", "null"],
    ].map(([number, role, state, suspension]) => `(${literal(id(number))},'fixture_${number}','fixture_${number}@example.invalid','Fixture ${number}',${literal(role)},${literal(state)},${suspension})`).join(",")};`);
}
before(async () => {
  const started = docker(["run", "--detach", "--rm", "--network=none", "--env=POSTGRES_DB=meridian_profile_test", "--env=POSTGRES_PASSWORD=local-fixture-only", "--label=meridian.test=profile-policy", image]);
  assert.equal(started.status, 0, started.stderr);
  container = started.stdout.trim();
  assert.match(container, /^[a-f0-9]{64}$/);
  let ready = false;
  for (let i = 0; i < 60; i++) {
    if (docker(["exec", container, "pg_isready", "-h", "127.0.0.1", "-U", "postgres", "-d", "meridian_profile_test"]).status === 0) { ready = true; break; }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  assert.ok(ready, "Profile test database did not start");
  sql(readFileSync(new URL("./profile-schema.sql", import.meta.url), "utf8"));
  for (const policy of inventory.policies) {
    sql(`create policy ${policy.policyname} on public.profiles for ${policy.cmd} to authenticated using (${policy.qual}) ${policy.with_check ? `with check (${policy.with_check})` : ""};`);
  }
  seed();
  originalFailure = raw(`update public.profiles set full_name='Expected failure' where id=${literal(id(1))};`, 1);
  beforeRepair = snapshot();
  sql(repair);
  afterRepair = snapshot();
});
beforeEach(seed);
after(() => {
  if (container && /^[a-f0-9]{64}$/.test(container)) assert.equal(docker(["rm", "--force", "--volumes", container]).status, 0);
});

test("the supplied policy reproduces 42P17 before the repair", () => {
  assert.notEqual(originalFailure.status, 0);
  assert.match(originalFailure.stderr, /42P17.*infinite recursion/s);
});
test("the repair preserves all rows, table grants, RLS, SELECT policy and existing helpers", () => {
  assert.deepEqual(afterRepair, beforeRepair);
  assert.equal(afterRepair.rls, true);
});
test("a client can update their own name and username without recursion", () => {
  sql(`update public.profiles set full_name=' Updated name ', username='new_client_name' where id=${literal(id(1))};`, 1);
  const row = json(`select to_jsonb(p) from public.profiles p where id=${literal(id(1))};`);
  assert.equal(row.full_name, "Updated name");
  assert.equal(row.username, "new_client_name");
  assert.equal(row.role, "client");
  assert.equal(row.email, "fixture_1@example.invalid");
});
test("all protected account fields remain immutable through ordinary authenticated writes", () => {
  for (const change of ["role='founder'", "employment_status='inactive'", "suspended_at=now()", "is_acting_ceo=true", "relationship_type='staff'", `department_id=${literal(id(900))}`, "email='other@example.invalid'", "created_at='1999-01-01Z'", `referred_by=${literal(id(2))}`, `id=${literal(id(999))}`]) {
    reject(`update public.profiles set ${change} where id=${literal(id(1))};`, 1);
  }
  assert.equal(sql(`select role from public.profiles where id=${literal(id(1))};`), "client");
});
test("a forbidden mixed update rolls back its otherwise valid name change", () => {
  reject(`update public.profiles set full_name='Must roll back', role='super_admin' where id=${literal(id(1))};`, 1);
  assert.equal(sql(`select full_name from public.profiles where id=${literal(id(1))};`), "Fixture 1");
});
test("known other-client profiles stay invisible and cannot be updated", () => {
  assert.equal(sql(`select count(*) from public.profiles where id=${literal(id(2))};`, 1), "0");
  assert.equal(sql(`with changed as (update public.profiles set full_name='Forbidden' where id=${literal(id(2))} returning id) select count(*) from changed;`, 1), "0");
  assert.equal(sql(`select full_name from public.profiles where id=${literal(id(2))};`), "Fixture 2");
});
test("staff read permission does not become another user's update permission", () => {
  assert.equal(sql(`select count(*) from public.profiles where id=${literal(id(2))};`, 3), "1");
  assert.equal(sql(`with changed as (update public.profiles set full_name='Forbidden' where id=${literal(id(2))} returning id) select count(*) from changed;`, 3), "0");
});
test("legacy Founder retains name editing but protected fields require a privileged operation", () => {
  sql(`update public.profiles set full_name='Founder edit' where id=${literal(id(2))};`, 4);
  reject(`update public.profiles set role='staff' where id=${literal(id(2))};`, 4);
  assert.equal(sql(`select full_name from public.profiles where id=${literal(id(2))};`), "Founder edit");
});
test("canonical and legacy active roles can edit their own permitted fields", () => {
  for (const actor of [3, 5, 8, 9, 10]) sql(`update public.profiles set full_name='Own edit' where id=${literal(id(actor))};`, actor);
});
test("inactive, suspended and unknown-role accounts cannot update themselves", () => {
  for (const actor of [6, 7, 11, 12]) reject(`update public.profiles set full_name='Forbidden' where id=${literal(id(actor))};`, actor);
});
test("anonymous and service SELECT-only roles gain no profile write privileges", () => {
  reject(`update public.profiles set full_name='Forbidden' where id=${literal(id(1))};`, 1, "42501", "anon");
  reject(`update public.profiles set full_name='Forbidden' where id=${literal(id(1))};`, 1, "42501", "service_role");
  assert.equal(sql("select has_function_privilege('anon','public.meridian_profile_actor_active()','execute');"), "f");
  assert.equal(sql("select has_function_privilege('authenticated','public.meridian_guard_profile_update()','execute');"), "f");
});
test("trusted SQL maintenance keeps its existing ability to manage account fields", () => {
  sql(`update public.profiles set role='staff', employment_status='inactive' where id=${literal(id(1))};`);
  assert.equal(sql(`select role from public.profiles where id=${literal(id(1))};`), "staff");
});
test("the database stamps updated_at instead of accepting a client-supplied old timestamp", () => {
  sql(`update public.profiles set full_name='Time test', updated_at='1900-01-01Z' where id=${literal(id(1))};`, 1);
  assert.equal(sql(`select updated_at > now() - interval '1 minute' from public.profiles where id=${literal(id(1))};`), "t");
});
test("invalid names and usernames fail atomically", () => {
  for (const change of [`full_name=${literal("a".repeat(201))}`, "full_name=E'bad\\nname'", "username='x'", "username='invalid username'"]) reject(`update public.profiles set ${change} where id=${literal(id(1))};`, 1, "22023");
});
test("request metadata cannot pretend to be a trusted database execution role", () => {
  reject(`set request.jwt.claim.role='service_role'; update public.profiles set role='founder' where id=${literal(id(1))};`, 1);
});
test("the AFTER guard also rejects protected fields altered by a later BEFORE trigger", () => {
  sql(`create function public.fixture_profile_change() returns trigger language plpgsql as $$ begin new.role:='founder'; return new; end; $$;
    create trigger zzzz_fixture_profile_change before update on public.profiles for each row execute function public.fixture_profile_change();`);
  reject(`update public.profiles set full_name='Must roll back' where id=${literal(id(1))};`, 1);
  assert.equal(sql(`select role from public.profiles where id=${literal(id(1))};`), "client");
});
test("the repair can be reapplied without duplicating triggers or changing grants", () => {
  const before = snapshot();
  sql(repair);
  assert.deepEqual(snapshot(), before);
  assert.equal(sql("select count(*) from pg_trigger where tgrelid='public.profiles'::regclass and tgname in ('meridian_profile_update_before','meridian_profile_update_after');"), "2");
});
test("a changed policy is rejected instead of overwriting new restrictions", t => {
  t.after(() => sql("alter policy profiles_self_update on public.profiles with check ((id=(select auth.uid())) or public.is_founder());"));
  sql("alter policy profiles_self_update on public.profiles with check (id=auth.uid() and full_name <> 'Locked');");
  const before = sql("select pg_get_expr(polwithcheck,polrelid) from pg_policy where polrelid='public.profiles'::regclass and polname='profiles_self_update';");
  reject(repair, null, "policy changed since inventory");
  assert.equal(sql("select pg_get_expr(polwithcheck,polrelid) from pg_policy where polrelid='public.profiles'::regclass and polname='profiles_self_update';"), before);
});

function contactOnlyPrivileges(t) {
  t.after(() => sql("revoke update(full_name,username) on public.profiles from authenticated; grant update on public.profiles to authenticated;"));
  sql("revoke update on public.profiles from authenticated;");
}
test("missing UPDATE privileges reproduce the live denial; the follow-up grants only contact columns", t => {
  contactOnlyPrivileges(t);
  const denied = raw(`update public.profiles set full_name='No grant' where id=${literal(id(1))};`, 1);
  assert.match(denied.stderr, /42501.*permission denied for table profiles/s);
  const before = snapshot();
  sql(contactGrant);
  assert.deepEqual(snapshot(), before, "Grant must preserve rows, table ACLs, policies and helpers");
  assert.deepEqual(json(`select jsonb_agg(attname order by attname) from pg_attribute
    where attrelid='public.profiles'::regclass and attnum>0 and not attisdropped
      and has_column_privilege('authenticated','public.profiles',attname,'UPDATE');`), ["full_name", "username"]);
  assert.equal(sql("select has_any_column_privilege('anon','public.profiles','UPDATE') or has_any_column_privilege('service_role','public.profiles','UPDATE');"), "f");
  sql(`update public.profiles set full_name='Contact only',username='contact_only' where id=${literal(id(1))};`, 1);
  const row = json(`select to_jsonb(p) from public.profiles p where id=${literal(id(1))};`);
  assert.equal(row.full_name, "Contact only");
  assert.equal(row.username, "contact_only");
  assert.equal(sql(`select updated_at>now()-interval '1 minute' from public.profiles where id=${literal(id(1))};`), "t");
  assert.equal(sql(`with changed as (update public.profiles set full_name='Forbidden' where id=${literal(id(2))} returning id) select count(*) from changed;`, 1), "0");
  for (const change of ["role='founder'", "employment_status='inactive'", "updated_at='1900-01-01Z'", "full_name='Must roll back',role='staff'"]) {
    reject(`update public.profiles set ${change} where id=${literal(id(1))};`, 1);
  }
  assert.equal(sql(`select full_name from public.profiles where id=${literal(id(1))};`), "Contact only");
  const beforeRepeat = sql("select attacl::text from pg_attribute where attrelid='public.profiles'::regclass and attname='full_name';");
  sql(contactGrant);
  assert.equal(sql("select attacl::text from pg_attribute where attrelid='public.profiles'::regclass and attname='full_name';"), beforeRepeat);
});
test("the contact grant refuses disabled guards before adding privileges", t => {
  contactOnlyPrivileges(t);
  t.after(() => sql("alter table public.profiles enable trigger meridian_profile_update_after;"));
  sql("alter table public.profiles disable trigger meridian_profile_update_after;");
  reject(contactGrant, null, "guards must be installed and enabled");
  assert.equal(sql("select has_any_column_privilege('authenticated','public.profiles','UPDATE');"), "f");
});
test("the contact grant refuses a changed row policy before adding privileges", t => {
  contactOnlyPrivileges(t);
  t.after(() => sql("alter policy profiles_self_update on public.profiles with check ((id=(select auth.uid())) or public.is_founder());"));
  sql("alter policy profiles_self_update on public.profiles with check (id=auth.uid() and full_name <> 'Locked');");
  reject(contactGrant, null, "policy differs");
  assert.equal(sql("select has_any_column_privilege('authenticated','public.profiles','UPDATE');"), "f");
});
