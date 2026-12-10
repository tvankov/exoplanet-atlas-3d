import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BAYER, alphaBrightest, countLetters, prefixOf, letterOf } from "../web/nameplay.js";

const sky = JSON.parse(readFileSync(new URL("../web/data/constellations.json", import.meta.url)));
const table = JSON.parse(readFileSync(new URL("../web/data/stars.json", import.meta.url))).stars;
const planets = table.flatMap((s) => s.planets);

test("letters: b is by far the most common, 4,757 times", () => {
  const c = countLetters(planets);
  assert.equal(c.b, 4757);
  assert.ok(c.b > c.c && c.c > c.d);
  assert.equal(letterOf("55 Cnc e"), "e");
});
test("prefixes: Kepler leads with 2,743 planets", () => {
  const n = {};
  for (const s of table) n[prefixOf(s.hostname)] = (n[prefixOf(s.hostname)] ?? 0) + s.planets.length;
  assert.equal(n.Kepler, 2743);
  assert.equal(Object.entries(n).sort((a, b) => b[1] - a[1])[0][0], "Kepler");
});
test("Greek letters: every named star is in its figure; alpha is not brightest in Orion and Gemini", () => {
  const mags = Object.fromEntries(Object.entries(sky.stars).map(([k, v]) => [k, v[3]]));
  for (const [id, list] of Object.entries(BAYER)) {
    const c = sky.constellations.find((x) => x.id === id);
    const ids = new Set(c.lines.flat().map(String));
    for (const [, name, hip] of list) assert.ok(ids.has(hip), `${name} in ${id}`);
  }
  assert.equal(alphaBrightest(BAYER.Ori, mags), false);
  assert.equal(alphaBrightest(BAYER.Gem, mags), false);
  assert.equal(alphaBrightest(BAYER.Tau, mags), true);
  assert.equal(alphaBrightest(BAYER.Leo, mags), true);
});
test("capital letters: 112 stars of the table end in A, B or C", () => {
  assert.equal(table.filter((s) => / [A-C]$/.test(s.hostname)).length, 112);
});
