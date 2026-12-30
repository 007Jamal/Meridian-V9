import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";

const image = "postgres:17-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325";
const env = { ...process.env };
for (const name of ["DOCKER_HOST", "DOCKER_CONTEXT", "DOCKER_TLS", "DOCKER_TLS_VERIFY", "DOCKER_CERT_PATH"]) delete env[name];
const dockerArgs = ["--host=unix:///var/run/docker.sock"];
const deliveryId = "00000000-0000-4000-8000-000000000181";
let container;

function docker(args, input) {
  return spawnSync("docker", [...dockerArgs, ...args], { env, input, encoding: "utf8", maxBuffer: 1024 * 1024 });
}

function sql(statement) {
  assert.match(container, /^[a-f0-9]{64}$/);
  const result = docker(["exec", "-i", container, "psql", "-U", "postgres", "-d", "notification_claim_test", "-X", "-q", "-t", "-A", "--set=ON_ERROR_STOP=1"], statement);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

function concurrentSql(statement) {
  return new Promise((resolve, reject) => {
    const child = spawn("docker", [...dockerArgs, "exec", "-i", container, "psql", "-U", "postgres", "-d", "notification_claim_test", "-X", "-q", "-t", "-A", "--set=ON_ERROR_STOP=1", "-c", statement], { env });
    let stdout = "", stderr = "";
    child.stdout.setEncoding("utf8"); child.stderr.setEncoding("utf8");
    child.stdout.on("data", chunk => { stdout += chunk; });
    child.stderr.on("data", chunk => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", code => code === 0 ? resolve(stdout.trim()) : reject(new Error(stderr || `psql exited ${code}`)));
  });
}

before(async () => {
  const started = docker(["run", "--detach", "--rm", "--network=none", "--env=POSTGRES_DB=notification_claim_test", "--env=POSTGRES_PASSWORD=local-fixture-only", "--label=meridian.test=notification-claim", image]);
  assert.equal(started.status, 0, started.stderr);
  container = started.stdout.trim();
  assert.match(container, /^[a-f0-9]{64}$/);
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (docker(["exec", container, "pg_isready", "-h", "127.0.0.1", "-U", "postgres", "-d", "notification_claim_test"]).status === 0) { ready = true; break; }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  assert.equal(ready, true, "Isolated PostgreSQL did not become ready");
  sql(`create table public.notification_deliveries (
    id uuid primary key,
    status text not null check (status in ('pending','processing','sent','failed')),
    attempt_count integer not null check (attempt_count >= 0),
    last_attempt_at timestamptz,
    sent_at timestamptz,
    provider_message_id text,
    error_message text
  );
  insert into public.notification_deliveries (id,status,attempt_count) values ('${deliveryId}','pending',0);`);
});

after(() => {
  if (container && /^[a-f0-9]{64}$/.test(container)) assert.equal(docker(["rm", "--force", "--volumes", container]).status, 0);
});

test("concurrent workers claim one pending delivery at most once", async () => {
  const claim = `begin;
    update public.notification_deliveries
    set status='processing', attempt_count=attempt_count+1, last_attempt_at=clock_timestamp()
    where id='${deliveryId}' and status='pending' and attempt_count=0
    returning id;
    select pg_sleep(0.6);
    commit;`;
  const first = concurrentSql(claim);
  await new Promise(resolve => setTimeout(resolve, 150));
  const second = concurrentSql(claim);
  const outputs = await Promise.all([first, second]);
  assert.equal(outputs.filter(output => output.includes(deliveryId)).length, 1);
  assert.equal(sql(`select status || ':' || attempt_count from public.notification_deliveries where id='${deliveryId}';`), "processing:1");
});

test("delivery finalization is compare-and-set from processing", () => {
  assert.equal(sql(`update public.notification_deliveries set status='sent', sent_at=clock_timestamp(), provider_message_id='msg-1' where id='${deliveryId}' and status='processing' returning id;`), deliveryId);
  assert.equal(sql(`update public.notification_deliveries set status='sent', sent_at=clock_timestamp(), provider_message_id='msg-2' where id='${deliveryId}' and status='processing' returning id;`), "");
  assert.equal(sql(`select status || ':' || provider_message_id from public.notification_deliveries where id='${deliveryId}';`), "sent:msg-1");
});
