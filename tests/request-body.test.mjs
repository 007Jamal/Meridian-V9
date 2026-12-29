import test from "node:test";
import assert from "node:assert/strict";
import { readBoundedJson } from "../lib/request-body.ts";

function streamedRequest(chunks, headers = {}) {
  let index = 0;
  let cancelled = false;
  const body = new ReadableStream({
    pull(controller) {
      if (index < chunks.length) controller.enqueue(new TextEncoder().encode(chunks[index++]));
      else controller.close();
    },
    cancel() { cancelled = true; },
  }, { highWaterMark: 0 });
  return { request: new Request("https://meridian.invalid/api/contact", { method: "POST", headers, body, duplex: "half" }), wasCancelled: () => cancelled };
}

test("bounded JSON reader parses valid UTF-8 inside the request limit", async () => {
  const { request } = streamedRequest([JSON.stringify({ message: "Lagos · Meridian" })], { "content-type": "application/json" });
  assert.deepEqual(await readBoundedJson(request, 128), { ok: true, value: { message: "Lagos · Meridian" } });
});

test("bounded JSON reader cancels a chunked body once its byte limit is exceeded", async () => {
  const chunks = ["{\"message\":\"", "x".repeat(40), "\"}"];
  const { request, wasCancelled } = streamedRequest(chunks);
  assert.deepEqual(await readBoundedJson(request, 32), { ok: false, status: 413 });
  assert.equal(wasCancelled(), true);
});

test("bounded JSON reader applies the small limit used by disabled generic Admin mutations", async () => {
  const { request, wasCancelled } = streamedRequest([JSON.stringify({ table: "projects", padding: "x".repeat(1100) })]);
  assert.deepEqual(await readBoundedJson(request, 1024), { ok: false, status: 413 });
  assert.equal(wasCancelled(), true);
});

test("bounded JSON reader rejects declared oversize and malformed UTF-8/JSON", async () => {
  const oversized = streamedRequest(["{}"], { "content-length": "129" });
  assert.deepEqual(await readBoundedJson(oversized.request, 128), { ok: false, status: 413 });
  const malformed = streamedRequest(["not json"]);
  assert.deepEqual(await readBoundedJson(malformed.request, 128), { ok: false, status: 400 });
  const invalidUtf8 = new Request("https://meridian.invalid/api/contact", {
    method: "POST",
    body: new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array([0xc3, 0x28])); controller.close(); } }, { highWaterMark: 0 }),
    duplex: "half",
  });
  assert.deepEqual(await readBoundedJson(invalidUtf8, 128), { ok: false, status: 400 });
});
