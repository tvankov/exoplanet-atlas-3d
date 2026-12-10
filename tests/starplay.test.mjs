import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { peakNm, luminosity, classOf, colourAt, countClasses, classColours } from "../web/starplay.js";

const table = JSON.parse(readFileSync(new URL("../web/data/stars.json", import.meta.url))).stars;
const star = (h) => table.find((s) => s.hostname === h);

test("Wien: the Sun shines most at about 500 nm, TRAPPIST-1 in the infrared", () => {
  assert.equal(Math.round(peakNm(5772)), 502);
  assert.ok(peakNm(star("TRAPPIST-1").st_teff) > 750);
});
test("luminosity: the Sun is 1, Proxima about a thousandth", () => {
  assert.equal(luminosity(1, 5772), 1);
  const p = star("Proxima Cen");
  const l = luminosity(p.st_rad, p.st_teff);
  assert.ok(l > 0.001 && l < 0.002, String(l));
});
test("classes of the table: 1,681 with a type, G 585, no O; every class colour from the table", () => {
  const c = countClasses(table);
  assert.equal(Object.values(c).reduce((a, b) => a + b.stars, 0), 1681);
  assert.equal(c.G.stars, 585);
  assert.equal(c.O.stars, 0);
  assert.equal(c.M.planets, 566);
  assert.equal(classOf(star("TRAPPIST-1")), "M");
  assert.equal(classOf(star("kap And")), "B");
  const col = classColours(table);
  assert.ok(Object.values(col).every((x) => /^#[0-9a-f]{6}$/i.test(x)));
  assert.equal(colourAt(table, 2566).hostname, "TRAPPIST-1");
});
