import test from "node:test";
import assert from "node:assert/strict";
import { analyse, clean, checks, meets, doseMsv, CHALLENGES, DEFAULT_DESIGN, SURFACE_MSV_DAY, NIGHT_H, solveDesign, rating } from "../web/moonbase-model.js";

const camp = CHALLENGES.find((c) => c.id === "camp");
const base = CHALLENGES.find((c) => c.id === "base");
const night = CHALLENGES.find((c) => c.id === "night");
const safe = CHALLENGES.find((c) => c.id === "safe");

test("the dose has no cover at 1.37 mSv a day and falls with the dust", () => {
  assert.ok(Math.abs(doseMsv(1, 0) - SURFACE_MSV_DAY) < 1e-9);
  assert.ok(doseMsv(100, 2) < doseMsv(100, 1));
  assert.ok(Math.abs(doseMsv(10, 1.5) - (10 * SURFACE_MSV_DAY) / Math.E) < 1e-9);
});
test("clean keeps the values in range", () => {
  const d = clean({ crew: 99, modules: -4, coverM: 50, site: "x", days: "abc" });
  assert.equal(d.crew, 12);
  assert.equal(d.modules, 1);
  assert.equal(d.coverM, 4);
  assert.equal(d.site, "pole");
  assert.equal(d.days, DEFAULT_DESIGN.days);
});
test("the equator has the long night, the pole short dark spells and ice", () => {
  assert.equal(analyse({ ...DEFAULT_DESIGN, site: "equator" }).nightH, NIGHT_H);
  assert.ok(analyse(DEFAULT_DESIGN).nightH < 150);
  // no ice at the equator: the water comes from the Earth
  assert.equal(analyse({ ...DEFAULT_DESIGN, site: "equator" }).mineKgDay, 0);
  assert.ok(analyse(DEFAULT_DESIGN).mineKgDay > 0);
});
test("a reactor shortens the battery that the night needs", () => {
  const a = analyse({ ...DEFAULT_DESIGN, reactor: false });
  const b = analyse({ ...DEFAULT_DESIGN, reactor: true });
  assert.ok(b.batteryNeedKwh < a.batteryNeedKwh);
});
test("room: 25 cubic metres per person", () => {
  assert.equal(analyse({ ...DEFAULT_DESIGN, crew: 4, modules: 2 }).roomOk, false);
  assert.equal(analyse({ ...DEFAULT_DESIGN, crew: 4, modules: 3 }).roomOk, true);
});
test("a tiny camp is not enough for the long missions", () => {
  assert.equal(meets({ ...DEFAULT_DESIGN, crew: 2, modules: 2, days: 14, coverM: 0, batteryKwh: 800, areaM2: 100, mine: false }, camp), true);
  assert.equal(meets(DEFAULT_DESIGN, base), false);
});
test("each mission can be solved within the lander's mass", () => {
  const solved = {
    camp: { site: "pole", crew: 2, modules: 2, days: 14, coverM: 0, areaM2: 80, batteryKwh: 800, reactor: false, mine: false },
    base: { site: "pole", crew: 4, modules: 3, days: 180, coverM: 1.6, areaM2: 120, batteryKwh: 400, reactor: true, mine: true },
    night: { site: "equator", crew: 4, modules: 3, days: 60, coverM: 1.6, areaM2: 120, batteryKwh: 1500, reactor: true, mine: false },
    safe: { site: "pole", crew: 6, modules: 4, days: 365, coverM: 2.6, areaM2: 160, batteryKwh: 1000, reactor: true, mine: true },
  };
  for (const ch of [camp, base, night, safe]) {
    const bad = checks(solved[ch.id], ch).filter((c) => !c.ok).map((c) => c.id);
    assert.deepEqual(bad, [], `${ch.id}: ${bad}`);
  }
});
test("the long night cannot be crossed on a battery alone within the lander's mass", () => {
  const d = { ...DEFAULT_DESIGN, site: "equator", modules: 3, batteryKwh: 5000, reactor: false, mine: false };
  assert.equal(analyse(d).massOk, false);
});

test("the solve button: every mission has an answer, and it earns three stars", () => {
  for (const ch of CHALLENGES) {
    const d = solveDesign(ch);
    assert.ok(d, ch.id);
    assert.ok(meets(d, ch), ch.id);
    assert.equal(rating(d, ch).stars, 3, ch.id);
  }
});

test("stars: none when the mission fails, a margin for the second, a light base for the third", () => {
  const ch = CHALLENGES.find((c) => c.id === "camp");
  assert.equal(rating({ ...DEFAULT_DESIGN, crew: 1, days: 7 }, ch).stars, 0);
  const lean = solveDesign(ch);
  const heavy = { ...lean, modules: 4, areaM2: 100, batteryKwh: 500, coverM: 3 }; // a margin, but far too heavy
  const h = rating(heavy, ch);
  assert.ok(h.reserve && !h.light);
  assert.equal(h.stars, 2);
});
