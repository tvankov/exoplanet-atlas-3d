import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { daysIn, sameDays, figureStars, viewFigure } from "../web/zodplay.js";

const data = JSON.parse(readFileSync(new URL("../web/data/constellations.json", import.meta.url)));

test("the Sun's days per constellation add up, Scorpius 7, Ophiuchus 18", () => {
  const d = daysIn(2026);
  assert.equal(Object.values(d).reduce((a, b) => a + b, 0), 365);
  assert.equal(Object.keys(d).length, 13);
  assert.equal(d.Sco, 7);
  assert.equal(d.Oph, 18);
});
test("sign and constellation agree on only a part of the year", () => {
  const n = sameDays(2026);
  assert.ok(n > 0 && n < 150, String(n));
});
test("Taurus: 46 to 484 light years, and the front view is the sky", () => {
  const stars = figureStars(data, "Tau");
  const ly = stars.map((s) => s.ly);
  assert.equal(Math.round(Math.min(...ly)), 46);
  assert.equal(Math.round(Math.max(...ly)), 484);
  // at 0 degrees the camera is at the Earth: the projected positions keep the angles between stars
  const front = viewFigure(stars, 0);
  const a = stars[0].v.map((c) => c / stars[0].ly);
  const b = stars[1].v.map((c) => c / stars[1].ly);
  const sky = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
  const pa = [front[0].x, front[0].y, 1];
  const pb = [front[1].x, front[1].y, 1];
  const n = (v) => Math.hypot(...v);
  const proj = Math.acos((pa[0] * pb[0] + pa[1] * pb[1] + 1) / (n(pa) * n(pb)));
  assert.ok(Math.abs(sky - proj) < 1e-9);
});
