import test from "node:test";
import assert from "node:assert/strict";
import { DIST_MLY, SORT_ROUND, KINDS, scoreSort } from "../web/galplay.js";

test("the Sombrero Galaxy is about 11 times as far as Andromeda", () => {
  assert.equal(Math.round(DIST_MLY.m104 / DIST_MLY.m31), 11);
});
test("the sorting round uses all four kinds and counts right answers", () => {
  assert.deepEqual([...new Set(SORT_ROUND.map((r) => r[0]))].sort(), [...KINDS].sort());
  assert.equal(scoreSort(SORT_ROUND.map((r) => r[0])), SORT_ROUND.length);
  assert.equal(scoreSort(SORT_ROUND.map(() => "irregular")), 1);
});
