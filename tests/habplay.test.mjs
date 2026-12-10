import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tempAt, zoneOf, verdictOf, isCandidate, C, SUN, ROCKY3, waterState } from "../web/habplay.js";
import { planetsOf } from "../web/exoplay.js";

const stars = JSON.parse(readFileSync(new URL("../web/data/stars.json", import.meta.url))).stars;

test("the Earth without air: about -19 °C, Venus about 26 °C", () => {
  assert.equal(C(tempAt(SUN, 1)), -19);
  assert.equal(C(tempAt(SUN, ROCKY3.venus.au)), 26);
  assert.equal(verdictOf(tempAt(SUN, 1)), "fit");
  assert.equal(verdictOf(tempAt(SUN, 0.3)), "hot");
});
test("the zones: the Sun's ends at about 2 AU, TRAPPIST-1's at about 0.05", () => {
  assert.equal(Math.round(zoneOf(SUN).outer * 10) / 10, 2);
  const t = stars.find((s) => s.hostname === "TRAPPIST-1");
  assert.equal(Math.round(zoneOf(t).outer * 100) / 100, 0.05);
});
test("the candidate rule finds the 36 planets the map marks", () => {
  const planets = planetsOf(stars);
  const mine = planets.filter(isCandidate).map((p) => p.pl_name).sort();
  const map = planets.filter((p) => p.habitable).map((p) => p.pl_name).sort();
  assert.equal(map.length, 36);
  assert.deepEqual(mine, map);
});
test("water", () => {
  assert.equal(waterState(-5), "ice");
  assert.equal(waterState(20), "liquid");
  assert.equal(waterState(120), "steam");
});
