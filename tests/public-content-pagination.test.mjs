import test from "node:test";
import assert from "node:assert/strict";
import { publicContentPage, publicContentWindow } from "../lib/public-content-pagination.ts";

test("public content pages reject malformed and unbounded page parameters", () => {
  assert.equal(publicContentPage(undefined), 1);
  assert.equal(publicContentPage("0"), 1);
  assert.equal(publicContentPage("-1"), 1);
  assert.equal(publicContentPage("1.5"), 1);
  assert.equal(publicContentPage("10001"), 1);
  assert.equal(publicContentPage(["3", "5"]), 3);
});

test("public content windows paginate without gaps when the first portfolio page reserves its concept card", () => {
  assert.deepEqual(publicContentWindow(1, 12), { page: 1, start: 0, visibleCount: 12, queryEnd: 12 });
  assert.deepEqual(publicContentWindow(2, 12), { page: 2, start: 12, visibleCount: 12, queryEnd: 24 });
  assert.deepEqual(publicContentWindow(1, 12, 1), { page: 1, start: 0, visibleCount: 11, queryEnd: 11 });
  assert.deepEqual(publicContentWindow(2, 12, 1), { page: 2, start: 11, visibleCount: 12, queryEnd: 23 });
  assert.deepEqual(publicContentWindow(3, 12, 1), { page: 3, start: 23, visibleCount: 12, queryEnd: 35 });
});
