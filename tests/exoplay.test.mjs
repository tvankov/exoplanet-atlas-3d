import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { transitDepth, RADII_KM, celsius, planetsOf, countByYear, countBy, planetCounts } from "../web/exoplay.js";

const stars = JSON.parse(readFileSync(new URL("../web/data/stars.json", import.meta.url))).stars;
const planets = planetsOf(stars);

test("a Jupiter dims the Sun by about 1 %, an Earth by less than 0.01 %", () => {
  assert.equal(Math.round(transitDepth(RADII_KM.jupiter) * 1000) / 10, 1.1);
  assert.ok(transitDepth(RADII_KM.earth) < 0.0001);
});
test("kelvin to °C", () => assert.equal(celsius(1459), 1186));
test("the numbers the games quote match the table", () => {
  assert.equal(planets.length, 6423);
  assert.equal(stars.length, 4819);
  const years = countByYear(planets);
  assert.equal(years[1992], 2);
  assert.equal(years[2016], 1504);
  assert.equal(years[2026], 360);
  assert.equal(Math.min(...Object.keys(years).map(Number)), 1992);
  const methods = Object.fromEntries(countBy(planets, "discoverymethod"));
  assert.equal(methods.Transit, 4770);
  assert.equal(Math.round((methods.Transit / planets.length) * 100), 74);
  const counts = planetCounts(stars);
  assert.equal(stars.length - counts[1], 1069);
  assert.equal(counts[8], 1);
});
