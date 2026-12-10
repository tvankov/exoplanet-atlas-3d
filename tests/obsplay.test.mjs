import test from "node:test";
import assert from "node:assert/strict";
import { dayOf, stretch, starAt, AGE_GYR, SUN_GYR, CMB_YEARS, MOM_MYR } from "../web/obsplay.js";

test("the cosmic year: the Sun forms at the beginning of September (day 243 of 365)", () => {
  assert.equal(Math.floor(dayOf((AGE_GYR - SUN_GYR) * 1e9)), 243);
});
test("the oldest light after about a quarter of an hour of the cosmic year", () => {
  assert.equal(Math.round(dayOf(CMB_YEARS[0]) * 24 * 60), 14);
  assert.equal(Math.floor(dayOf(MOM_MYR * 1e6)), 7);
});
test("a redshift of 14.44 stretches the light 15.44 times", () => {
  assert.equal(stretch(14.44), 15.44);
});
test("the star whose light set off about 4 years ago is Proxima", () => {
  const stars = [{ hostname: "Proxima Cen", dist_ly: 4.24 }, { hostname: "eps Eri", dist_ly: 10.45 }];
  assert.equal(starAt(stars, 4).hostname, "Proxima Cen");
});
