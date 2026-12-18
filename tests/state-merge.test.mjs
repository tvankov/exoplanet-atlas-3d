// Tests of the merge of the explorer's log (web/state-merge.js). Run with: node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import { mergeState } from "../web/state-merge.js";

const empty = { favourites: [], history: [], progress: {}, done: {}, total: {}, xp: 0, badges: [] };

test("merging with nothing changes nothing", () => {
  const s = { favourites: [{ name: "Proxima Cen b", t: 5 }], history: [], progress: {}, done: { "d-answer": 100 }, total: { trip: 2 }, xp: 41, badges: [{ id: "first-look", t: 1 }] };
  assert.deepEqual(mergeState(s, empty), mergeState(s, s));
  assert.equal(mergeState(s, empty).xp, 41);
  assert.deepEqual(mergeState(empty, s).badges, s.badges);
});

test("favourites and history are joined, every name once, the newest first", () => {
  const a = { favourites: [{ name: "A", t: 1 }, { name: "B", t: 5 }], history: [{ name: "X", t: 10 }] };
  const b = { favourites: [{ name: "B", t: 9 }, { name: "C", t: 3 }], history: [{ name: "Y", t: 20 }, { name: "X", t: 2 }] };
  const m = mergeState(a, b);
  assert.deepEqual(m.favourites.map((f) => f.name), ["B", "C", "A"]);
  assert.equal(m.favourites[0].t, 9);
  assert.deepEqual(m.history.map((h) => h.name), ["Y", "X"]);
});

test("the history keeps at most 12 places", () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ name: `P${i}`, t: i }));
  assert.equal(mergeState({ history: many }, {}).history.length, 12);
});

test("counters: the higher one wins; lists of ids are joined", () => {
  const m = mergeState({ total: { trip: 3, planets: ["a", "b"] }, xp: 10 }, { total: { trip: 1, planets: ["b", "c"], measure: 2 }, xp: 30 });
  assert.equal(m.total.trip, 3);
  assert.equal(m.total.measure, 2);
  assert.deepEqual(m.total.planets.sort(), ["a", "b", "c"]);
  assert.equal(m.xp, 30);
});

test("a mission finished on one side is finished; the newer period wins for the progress", () => {
  const a = { done: { m1: 100, m2: 5 }, progress: { m1: { period: 100, n: 1, ids: [] }, m3: { period: 7, n: 2, ids: [] } } };
  const b = { done: { m1: 90, m2: 8 }, progress: { m3: { period: 8, n: 1, ids: [] }, m4: { period: 8, n: 0, ids: ["x"] } } };
  const m = mergeState(a, b);
  assert.equal(m.done.m1, 100);
  assert.equal(m.done.m2, 8);
  assert.equal(m.progress.m3.period, 8); // the older period is over
  assert.deepEqual(m.progress.m4.ids, ["x"]);
});

test("the same period: the higher count and the joined ids", () => {
  const m = mergeState({ progress: { u: { period: 4, n: 2, ids: ["a"] } } }, { progress: { u: { period: 4, n: 3, ids: ["b"] } } });
  assert.equal(m.progress.u.n, 3);
  assert.deepEqual(m.progress.u.ids.sort(), ["a", "b"]);
});

test("badges are joined, the earlier time stays", () => {
  const m = mergeState({ badges: [{ id: "a", t: 9 }] }, { badges: [{ id: "a", t: 4 }, { id: "b", t: 5 }] });
  assert.equal(m.badges.length, 2);
  assert.equal(m.badges.find((b) => b.id === "a").t, 4);
});

test("damaged data does not break it", () => {
  const m = mergeState({ favourites: "x", xp: "many", total: null }, { favourites: [null, { name: 5 }, { name: "ok", t: "late" }], badges: [{}, null] });
  assert.deepEqual(m.favourites, [{ name: "ok", t: 0 }]);
  assert.equal(m.xp, 0);
  assert.deepEqual(m.badges, []);
});
test("mission control: what has been delivered only grows, from both sides", async () => {
  const { mergeSims } = await import("../web/state-merge.js");
  const a = { control: { delivered: { moon: { modules: 2, solar: 50 } }, loading: { moon: { solar: 50 } }, t: 5 } };
  const b = { control: { delivered: { moon: { modules: 1, solar: 150 }, mars: { modules: 1 } }, loading: {}, t: 9 } };
  const m = mergeSims(a, b).control;
  assert.equal(m.delivered.moon.modules, 2);
  assert.equal(m.delivered.moon.solar, 150);
  assert.equal(m.delivered.mars.modules, 1);
  assert.equal(m.t, 9);
});
test("mission control: the reports of a base come from the side that has lived longer there", async () => {
  const { mergeSims } = await import("../web/state-merge.js");
  const a = { control: { delivered: {}, base: { moon: { day: 3, health: 90 } }, t: 5 } };
  const b = { control: { delivered: {}, base: { moon: { day: 9, health: 60 }, mars: { day: 1, health: 100 } }, t: 4 } };
  const m = mergeSims(a, b).control.base;
  assert.equal(m.moon.day, 9);
  assert.equal(m.mars.day, 1);
});
test("mission control: own missions are joined, and one that was deleted on one side stays deleted", async () => {
  const { mergeSims } = await import("../web/state-merge.js");
  const m1 = { id: "custom-a", kind: "rocket", programme: "moon", payloadT: 25, t: 1 };
  const m2 = { id: "custom-b", kind: "rocket", programme: "mars", payloadT: 20, t: 2 };
  const a = { control: { delivered: {}, custom: [m1, m2], t: 5 } };
  const b = { control: { delivered: {}, custom: [m1], removed: ["custom-a"], t: 6 } };
  const m = mergeSims(a, b).control;
  assert.deepEqual(m.custom.map((x) => x.id), ["custom-b"]);
  assert.ok(m.removed.includes("custom-a"));
});

test("the layout of a base: the newer side wins as a whole, so a reset is not undone by an older device", () => {
  const mk = (t, layout) => ({ ...empty, sims: { control: { delivered: {}, t, layout } } });
  const old = mk(10, { moon: { ltv: { x: 5, z: 6, ry: 1 }, farm: { x: 1, z: 2, ry: 0 } } });
  const reset = mk(20, { moon: {} });
  assert.deepEqual(mergeState(old, reset).sims.control.layout, { moon: {} });
  assert.deepEqual(mergeState(reset, old).sims.control.layout, { moon: {} });
  const moved = mk(30, { moon: { ltv: { x: 7, z: 8, ry: 2 }, bad: { x: "a", z: 1 } } });
  assert.deepEqual(mergeState(old, moved).sims.control.layout, { moon: { ltv: { x: 7, z: 8, ry: 2 } } });
});
