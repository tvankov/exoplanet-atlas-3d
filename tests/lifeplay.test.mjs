import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { teaspoonKg, endOf, kindOf, density } from "../web/lifeplay.js";

const table = JSON.parse(readFileSync(new URL("../web/data/stars.json", import.meta.url))).stars;
const star = (h) => table.find((s) => s.hostname === h);

test("the Sun's mean density is about 1,400 kg per cubic metre", () => {
  assert.equal(Math.round(density(1, 1) / 100) * 100, 1400);
});
test("a teaspoon of WD 1856+534 weighs about 1.6 tonnes on average", () => {
  const s = star("WD 1856+534");
  assert.equal(Math.round(teaspoonKg(s.st_mass, s.st_rad) / 100) / 10, 1.6);
});
test("ends and kinds", () => {
  assert.equal(endOf(1), "white");
  assert.equal(endOf(7.5), "unsure");
  assert.equal(endOf(20), "nova");
  assert.equal(kindOf(star("WD 1856+534")), "dwarf");
  assert.equal(kindOf(star("HD 18438")), "giant");
  assert.equal(kindOf(star("51 Peg")), "main");
});
