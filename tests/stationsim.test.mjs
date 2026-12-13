import test from "node:test";
import assert from "node:assert/strict";
import { analyse, clean, checks, meets, CHALLENGES, DEFAULT_DESIGN, dosePerDay, reboostDvYear, periodS, eclipseShare, solveDesign, rating } from "../web/station-model.js";

test("the ISS orbit: 92.9 minutes and up to 36 minutes of shadow at 408 km", () => {
  assert.ok(Math.abs(periodS(408) / 60 - 92.7) < 0.6);
  assert.ok(Math.abs((periodS(408) * eclipseShare(408)) / 60 - 36) < 1.5);
});
test("clean keeps the values in range", () => {
  const d = clean({ altKm: 5, crew: 99, pairs: 0, ports: -3, days: "x" });
  assert.equal(d.altKm, 300);
  assert.equal(d.crew, 12);
  assert.equal(d.pairs, 1);
  assert.equal(d.ports, 1);
  assert.equal(d.days, DEFAULT_DESIGN.days);
});
test("an ISS-sized station makes about 90 kW with eight wings", () => {
  assert.ok(Math.abs(analyse({ ...DEFAULT_DESIGN, pairs: 4 }).genKw - 89.6) < 0.1);
});
test("higher orbits take more radiation, lower ones need more fuel", () => {
  assert.ok(dosePerDay(500) > dosePerDay(400));
  assert.ok(reboostDvYear(350) > reboostDvYear(450));
  assert.ok(analyse({ ...DEFAULT_DESIGN, altKm: 330 }).fuelKg > analyse({ ...DEFAULT_DESIGN, altKm: 450 }).fuelKg);
});
test("all the power ends as heat: the radiators must take it away", () => {
  assert.equal(analyse({ ...DEFAULT_DESIGN, radiators: 0 }).heatOk, false);
  assert.equal(analyse({ ...DEFAULT_DESIGN, radiators: 8 }).heatOk, true);
});
test("room: 25 cubic metres per person, the node counts", () => {
  assert.equal(analyse({ ...DEFAULT_DESIGN, crew: 7, hab: 2, lab: 1 }).roomOk, false);
  assert.equal(analyse({ ...DEFAULT_DESIGN, crew: 7, hab: 3, lab: 1 }).roomOk, true);
});
test("each mission can be solved", () => {
  const solved = {
    first: { altKm: 400, crew: 3, hab: 1, lab: 0, pairs: 2, radiators: 2, batteryKwh: 40, ports: 1, arm: false, days: 90 },
    iss: { altKm: 408, crew: 7, hab: 3, lab: 1, pairs: 4, radiators: 5, batteryKwh: 80, ports: 2, arm: true, days: 180 },
    science: { altKm: 420, crew: 4, hab: 1, lab: 3, pairs: 4, radiators: 7, batteryKwh: 120, ports: 1, arm: true, days: 180 },
    traffic: { altKm: 408, crew: 6, hab: 3, lab: 0, pairs: 3, radiators: 4, batteryKwh: 60, ports: 4, arm: false, days: 180 },
  };
  for (const ch of CHALLENGES) {
    const bad = checks(solved[ch.id], ch).filter((c) => !c.ok).map((c) => c.id);
    assert.deepEqual(bad, [], `${ch.id}: ${bad}`);
  }
});
test("the default is not yet a mission", () => {
  assert.equal(meets(DEFAULT_DESIGN, CHALLENGES.find((c) => c.id === "iss")), false);
});

test("the solve button: every mission has an answer, and it earns three stars", () => {
  for (const ch of CHALLENGES) {
    const d = solveDesign(ch);
    assert.ok(d, ch.id);
    assert.ok(meets(d, ch), ch.id);
    assert.equal(rating(d, ch).stars, 3, ch.id);
  }
});

test("stars: none when the mission fails, a margin for the second, a light station for the third", () => {
  const ch = CHALLENGES.find((c) => c.id === "first");
  assert.equal(rating({ ...DEFAULT_DESIGN, crew: 1, days: 30 }, ch).stars, 0);
  const lean = solveDesign(ch);
  const heavy = { ...lean, hab: 5, pairs: 4, radiators: 8, batteryKwh: 300 }; // a margin, but far too heavy
  const h = rating(heavy, ch);
  assert.ok(h.reserve && !h.light);
  assert.equal(h.stars, 2);
});
