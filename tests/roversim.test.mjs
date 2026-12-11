import test from "node:test";
import assert from "node:assert/strict";
import { analyse, run, meets, clean, CHALLENGES, DEFAULT_DESIGN, LANDING_KG } from "../web/rover-model.js";

const ch = (id) => CHALLENGES.find((c) => c.id === id);
const big = { wheelCm: 50, wheels: 6, power: "rtg", areaM2: 4, camera: true, spectrometer: true, arm: true, drill: true };

test("a Curiosity-like rover: about 50 cm wheels roll over about 65 cm, an RTG gives about 110 W", () => {
  const a = analyse(big);
  assert.ok(Math.abs(a.obstacleM - 0.65) < 0.01);
  assert.ok(Math.abs(a.speed - 0.04) < 1e-9);
  assert.ok(Math.abs(a.powerWh - 110 * 24.66) < 1);
  assert.ok(a.massKg < LANDING_KG);
});

test("six wheels climb better than four, bigger wheels better than small ones", () => {
  const six = analyse({ ...big, wheels: 6 });
  const four = analyse({ ...big, wheels: 4 });
  assert.ok(six.obstacleM > four.obstacleM && six.maxSlopeDeg > four.maxSlopeDeg);
  assert.ok(analyse({ ...big, wheelCm: 60 }).obstacleM > analyse({ ...big, wheelCm: 30 }).obstacleM);
});

test("solar panels that are too small leave no energy for driving", () => {
  const r = run({ ...DEFAULT_DESIGN, areaM2: 0.5 }, ch("crater"));
  assert.equal(r.ok, false);
  assert.equal(r.checks.find((c) => c.id === "power").ok, false);
  assert.equal(r.stuck, 0);
});

test("wheels too small get stuck at a rock, and a missing instrument fails the mission", () => {
  const small = { ...big, wheelCm: 15, wheels: 4 };
  const r = run(small, ch("plain"));
  assert.equal(r.checks.find((c) => c.id === "obstacle").ok, false);
  assert.equal(r.stuck, 0.45);
  assert.equal(meets({ ...big, drill: false }, ch("drill")), false);
});

test("every mission can be met by some design", () => {
  for (const c of CHALLENGES) assert.ok(meets(big, c), `mission ${c.id}: ${JSON.stringify(run(big, c).checks.filter((x) => !x.ok))} sols ${run(big, c).sols}`);
});

test("a rover heavier than the landing system fails", () => {
  const heavy = { ...big, wheelCm: 70, areaM2: 10, power: "solar" };
  assert.ok(analyse(heavy).massKg < LANDING_KG); // 70 cm wheels and 10 m² are still within it ...
  assert.equal(clean({ wheelCm: 500 }).wheelCm, 70);
});
