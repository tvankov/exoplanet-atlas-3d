import test from "node:test";
import assert from "node:assert/strict";
import { horizonKm, escapeKmS, densityOf, SGR_A, M87, AU_KM } from "../web/compactplay.js";
import { SUN_KG } from "../web/lifeplay.js";

test("a black hole of the Sun's mass is about 3 km in radius", () => {
  assert.equal(Math.round(horizonKm(SUN_KG) * 10) / 10, 3);
});
test("escape speed: about 618 km/s from the Sun, the speed of light at the horizon", () => {
  assert.equal(Math.round(escapeKmS(SUN_KG, 695700)), 618);
  assert.equal(Math.round(escapeKmS(SUN_KG, horizonKm(SUN_KG))), 299792);
});
test("Sagittarius A* fits inside Mercury's orbit; M87* is bigger than Neptune's", () => {
  assert.ok(horizonKm(SGR_A.suns * SUN_KG) / AU_KM < 0.387);
  assert.ok(horizonKm(M87.suns * SUN_KG) / AU_KM > 30);
});
test("a sugar cube of a 20 km ball with the Sun's mass: about half a trillion kg", () => {
  const kg = densityOf(SUN_KG, 10) / 1e6;
  assert.ok(kg > 4e11 && kg < 5e11);
});
