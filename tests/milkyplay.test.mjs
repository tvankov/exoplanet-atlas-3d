import test from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { lapMyr, countYears, starsInCone, makeSlab, MAP_GAIA } from "../web/milkyplay.js";

test("one lap at 26,000 light years and 720,000 km/h: about 245 million years", () => {
  assert.equal(Math.round(lapMyr() / 5) * 5, 245);
});
test("counting 100 billion stars one a second takes more than 3,000 years", () => {
  assert.ok(countYears(100e9) > 3000 && countYears(100e9) < 3200);
});
test("the play model: many more stars along the disk than out of it", () => {
  const slab = makeSlab(4000);
  assert.ok(starsInCone(slab, 0) > 5 * starsInCone(slab, 90));
});
test("the Gaia counts match the files of the map (16 bytes a star)", () => {
  assert.equal(statSync(new URL("../web/data/gaia_stars.bin", import.meta.url)).size / 16, MAP_GAIA.near);
  assert.equal(statSync(new URL("../web/data/gaia_deep.bin", import.meta.url)).size / 16, MAP_GAIA.bright);
});
