import test from "node:test";
import assert from "node:assert/strict";
import { centreShare, PAIR, wobble, SHIPS, yearsToProxima, yearsAtShare, STARS, SUN_KM } from "../web/alphaplay.js";

test("the heavier star A goes round the smaller circle", () => {
  const a = centreShare(PAIR.massA, PAIR.massB);
  const b = centreShare(PAIR.massB, PAIR.massA);
  assert.ok(a < b);
  assert.ok(Math.abs(a + b - 1) < 1e-12);
});
test("A is about 854,000 km in radius, as ESO says", () => {
  assert.equal(Math.round((STARS.a.radius * SUN_KM) / 1000), 854);
  assert.equal(Math.round((STARS.b.radius * SUN_KM) / 1000), 602);
});
test("the star wobbles at most 5 km/h, towards us and away", () => {
  assert.equal(wobble(Math.PI), 5);
  assert.equal(wobble(0), -5);
});
test("journey times: Voyager about 75,000, Parker about 6,600 years, light 4.25", () => {
  const t = Object.fromEntries(SHIPS.map((s) => [s.id, yearsToProxima(s.kms)]));
  assert.equal(Math.round(t.voyager / 1000), 75);
  assert.equal(Number(t.parker.toPrecision(2)), 6600);
  assert.ok(Math.abs(t.light - 4.25) < 1e-9);
  assert.ok(Math.abs(yearsAtShare(0.2125) - 20) < 1e-9);
});
