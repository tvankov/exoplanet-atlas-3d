// The parts the stars unlock (web/unlocks.js) and what they change in the models
import { test } from "node:test";
import assert from "node:assert/strict";
import { UNLOCKS, starTotal, isOpen, nextUnlock } from "../web/unlocks.js";
import { analyse as analyseSat, clean as cleanSat, ROSA_SHARE } from "../web/satellite-model.js";
import { analyse as analyseBase, clean as cleanBase, MODULE, INFLATABLE, moduleKg } from "../web/moonbase-model.js";
import { ENGINES, solveDesign, CHALLENGES } from "../web/rocketsim.js";

test("the stars of all workshops are added up", () => {
  const sims = { rocket: { stars: { moon: 3, liftoff: 2 } }, satellite: { stars: { moon: 1 } }, control: {} };
  assert.equal(starTotal(sims), 6);
  assert.equal(starTotal({}), 0);
});

test("a part opens at its number of stars, the next one is the first still locked", () => {
  const ten = { rocket: { stars: { a: 3, b: 3, c: 3, d: 1 } } };
  assert.equal(isOpen(ten, "raptor"), true);
  assert.equal(isOpen(ten, "rosa"), false);
  assert.equal(nextUnlock(ten).id, "rosa");
  assert.equal(nextUnlock({}).id, UNLOCKS[0].id);
});

test("the roll-out wings make the panels 20 % lighter, and only when chosen", () => {
  const ch = { id: "x" };
  const plain = cleanSat({ areaM2: 10 });
  const rosa = cleanSat({ areaM2: 10, rosa: true });
  assert.equal(ROSA_SHARE, 0.8);
  assert.ok(Math.abs(analyseSat(plain, ch).massKg - analyseSat(rosa, ch).massKg - 10 * 4 * 0.2) < 1e-9);
  assert.equal(cleanSat({}).rosa, false);
});

test("an inflatable module has the mass per m³ of BEAM (1,413 kg for 16 m³)", () => {
  assert.equal(INFLATABLE.kg, Math.round((MODULE.m3 * 1413) / 16));
  assert.equal(moduleKg({ inflatable: true }), INFLATABLE.kg);
  assert.equal(moduleKg({}), MODULE.kg);
  const a = analyseBase(cleanBase({ modules: 2 }), { id: "x" });
  const b = analyseBase(cleanBase({ modules: 2, inflatable: true }), { id: "x" });
  assert.ok(Math.abs(a.massKg - b.massKg - 2 * (MODULE.kg - INFLATABLE.kg)) < 1e-6);
});

test("the Raptor is an unlocked engine: the helper never uses it", () => {
  assert.equal(ENGINES.RAPTOR.unlock, "raptor");
  for (const ch of CHALLENGES) {
    const d = solveDesign(ch);
    if (d) assert.ok(d.stages.every((s) => s.engine !== "RAPTOR"), ch.id);
  }
});
